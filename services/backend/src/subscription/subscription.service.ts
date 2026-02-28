import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service';
import { WechatPayService } from '../payment/wechat-pay.service';
import { AlipayService } from '../payment/alipay.service';
import { v4 as uuid } from 'uuid';

@Injectable()
export class SubscriptionService {
  constructor(
    private readonly db: DatabaseService,
    private readonly wechatPay: WechatPayService,
    private readonly alipay: AlipayService,
    private readonly config: ConfigService,
  ) {}

  /** 获取智能体定价信息 */
  getAgentPricing(agentId: string) {
    const d = this.db.getDb();
    const row = d.prepare(`
      SELECT id, name, pricing_type, monthly_price, quarterly_price, yearly_price,
             trial_days, daily_free_quota
      FROM agents WHERE id = ?
    `).get(agentId) as any;
    if (!row) return null;
    return {
      agentId: row.id,
      agentName: row.name,
      pricingType: row.pricing_type || 'free',
      monthlyPrice: row.monthly_price || 0,
      quarterlyPrice: row.quarterly_price || 0,
      yearlyPrice: row.yearly_price || 0,
      trialDays: row.trial_days || 0,
      dailyFreeQuota: row.daily_free_quota || 0,
    };
  }

  /** 管理员设置智能体定价 */
  updateAgentPricing(agentId: string, pricing: {
    pricingType?: string; monthlyPrice?: number; quarterlyPrice?: number;
    yearlyPrice?: number; trialDays?: number; dailyFreeQuota?: number;
  }) {
    const d = this.db.getDb();
    const fields: string[] = [];
    const values: any[] = [];
    if (pricing.pricingType !== undefined) { fields.push('pricing_type = ?'); values.push(pricing.pricingType); }
    if (pricing.monthlyPrice !== undefined) { fields.push('monthly_price = ?'); values.push(pricing.monthlyPrice); }
    if (pricing.quarterlyPrice !== undefined) { fields.push('quarterly_price = ?'); values.push(pricing.quarterlyPrice); }
    if (pricing.yearlyPrice !== undefined) { fields.push('yearly_price = ?'); values.push(pricing.yearlyPrice); }
    if (pricing.trialDays !== undefined) { fields.push('trial_days = ?'); values.push(pricing.trialDays); }
    if (pricing.dailyFreeQuota !== undefined) { fields.push('daily_free_quota = ?'); values.push(pricing.dailyFreeQuota); }
    if (fields.length === 0) return;
    values.push(agentId);
    d.prepare(`UPDATE agents SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  }
  /** 获取用户所有订阅 */
  getUserSubscriptions(userId: string) {
    this.cleanExpiredSubscriptions();
    const d = this.db.getDb();
    return d.prepare(`
      SELECT s.*, a.name as agent_name, a.avatar as agent_avatar
      FROM agent_subscriptions s
      JOIN agents a ON a.id = s.agent_id
      WHERE s.user_id = ? AND s.status IN ('active', 'trial')
      ORDER BY s.subscribed_at DESC
    `).all(userId).map(this.mapSubscription);
  }

  /** 检查用户是否已订阅某智能体 */
  hasActiveSubscription(userId: string, agentId: string): boolean {
    const d = this.db.getDb();
    const row = d.prepare(`
      SELECT id FROM agent_subscriptions
      WHERE user_id = ? AND agent_id = ? AND status IN ('active', 'trial')
        AND (end_date IS NULL OR end_date > datetime('now'))
    `).get(userId, agentId);
    return !!row;
  }

  /** 订阅智能体 */
  subscribe(userId: string, agentId: string, billingCycle: string, orderId?: string) {
    const d = this.db.getDb();
    const pricing = this.getAgentPricing(agentId);
    if (!pricing) throw new Error('Agent not found');

    // 防止绕过付费：付费智能体必须通过支付订单订阅
    if (pricing.pricingType === 'paid' && !orderId) {
      throw new Error('付费智能体需要通过支付订阅');
    }

    // 计算订阅时长
    const now = new Date();
    const end = new Date(now);
    if (billingCycle === 'monthly') end.setMonth(end.getMonth() + 1);
    else if (billingCycle === 'quarterly') end.setMonth(end.getMonth() + 3);
    else if (billingCycle === 'yearly') end.setFullYear(end.getFullYear() + 1);

    // 检查是否已有订阅，有则续期
    const existing = d.prepare(`
      SELECT id, end_date FROM agent_subscriptions
      WHERE user_id = ? AND agent_id = ? AND status IN ('active', 'trial')
    `).get(userId, agentId) as any;

    if (existing) {
      const currentEnd = new Date(existing.end_date);
      const newEnd = currentEnd > now ? new Date(currentEnd) : new Date(now);
      if (billingCycle === 'monthly') newEnd.setMonth(newEnd.getMonth() + 1);
      else if (billingCycle === 'quarterly') newEnd.setMonth(newEnd.getMonth() + 3);
      else if (billingCycle === 'yearly') newEnd.setFullYear(newEnd.getFullYear() + 1);

      d.prepare(`
        UPDATE agent_subscriptions SET end_date = ?, billing_cycle = ?, status = 'active'
        WHERE id = ?
      `).run(newEnd.toISOString(), billingCycle, existing.id);
      return { subscriptionId: existing.id, endDate: newEnd.toISOString() };
    }

    const id = uuid();
    d.prepare(`
      INSERT INTO agent_subscriptions (id, user_id, agent_id, billing_cycle, start_date, end_date, auto_renew, status)
      VALUES (?, ?, ?, ?, ?, ?, 1, 'active')
    `).run(id, userId, agentId, billingCycle, now.toISOString(), end.toISOString());
    return { subscriptionId: id, endDate: end.toISOString() };
  }

  /** 开始免费试用 */
  startTrial(userId: string, agentId: string) {
    const d = this.db.getDb();
    const pricing = this.getAgentPricing(agentId);
    if (!pricing || pricing.trialDays <= 0) throw new Error('Trial not available');
    if (this.hasActiveSubscription(userId, agentId)) throw new Error('Already subscribed');

    // 检查是否已经试用过
    const tried = d.prepare(`
      SELECT id FROM agent_subscriptions WHERE user_id = ? AND agent_id = ? AND trial_end_date IS NOT NULL
    `).get(userId, agentId);
    if (tried) throw new Error('Trial already used');

    const now = new Date();
    const trialEnd = new Date(now);
    trialEnd.setDate(trialEnd.getDate() + pricing.trialDays);

    const id = uuid();
    d.prepare(`
      INSERT INTO agent_subscriptions (id, user_id, agent_id, billing_cycle, start_date, end_date, auto_renew, status, trial_end_date)
      VALUES (?, ?, ?, 'monthly', ?, ?, 0, 'trial', ?)
    `).run(id, userId, agentId, now.toISOString(), trialEnd.toISOString(), trialEnd.toISOString());
    return { subscriptionId: id, trialEndDate: trialEnd.toISOString() };
  }

  /** 取消自动续费 */
  cancelAutoRenew(userId: string, subscriptionId: string) {
    const d = this.db.getDb();
    d.prepare(`
      UPDATE agent_subscriptions SET auto_renew = 0
      WHERE id = ? AND user_id = ?
    `).run(subscriptionId, userId);
  }

  /** 取消订阅（立即失效） */
  cancelSubscription(userId: string, subscriptionId: string) {
    const d = this.db.getDb();
    d.prepare(`
      UPDATE agent_subscriptions SET status = 'cancelled', auto_renew = 0
      WHERE id = ? AND user_id = ?
    `).run(subscriptionId, userId);
  }
  // ============ 组合包 ============

  /** 获取所有组合包（管理员，含 inactive） */
  getAllBundles() {
    const d = this.db.getDb();
    return d.prepare('SELECT * FROM subscription_bundles ORDER BY sort_order').all().map(this.mapBundle);
  }

  /** 获取所有组合包 */
  getBundles() {
    const d = this.db.getDb();
    return d.prepare(`SELECT * FROM subscription_bundles WHERE status = 'active' ORDER BY sort_order`).all().map(this.mapBundle);
  }

  /** 创建组合包 */
  createBundle(data: Record<string, any>) {
    const d = this.db.getDb();
    const id = uuid();
    d.prepare(`
      INSERT INTO subscription_bundles (id, name, description, monthly_price, quarterly_price, yearly_price, agent_ids, status, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, data.name || '新组合包', data.description || '',
      data.monthlyPrice || 0, data.quarterlyPrice || 0, data.yearlyPrice || 0,
      JSON.stringify(data.agentIds || []), data.status || 'active', data.sortOrder || 0,
    );
    return this.getBundleById(id);
  }

  /** 更新组合包 */
  updateBundle(id: string, updates: Record<string, any>) {
    const d = this.db.getDb();
    const existing = d.prepare('SELECT id FROM subscription_bundles WHERE id = ?').get(id);
    if (!existing) return null;
    const sets: string[] = [];
    const vals: any[] = [];
    const fieldMap: Record<string, string> = {
      name: 'name', description: 'description', status: 'status',
      monthlyPrice: 'monthly_price', quarterlyPrice: 'quarterly_price',
      yearlyPrice: 'yearly_price', sortOrder: 'sort_order',
    };
    for (const [key, col] of Object.entries(fieldMap)) {
      if (updates[key] !== undefined) { sets.push(`${col} = ?`); vals.push(updates[key]); }
    }
    if (updates.agentIds) { sets.push('agent_ids = ?'); vals.push(JSON.stringify(updates.agentIds)); }
    if (sets.length === 0) return this.getBundleById(id);
    vals.push(id);
    d.prepare(`UPDATE subscription_bundles SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    return this.getBundleById(id);
  }

  /** 删除组合包 */
  deleteBundle(id: string): boolean {
    const r = this.db.getDb().prepare('DELETE FROM subscription_bundles WHERE id = ?').run(id);
    return r.changes > 0;
  }

  /** 获取单个组合包 */
  getBundleById(id: string) {
    const row = this.db.getDb().prepare('SELECT * FROM subscription_bundles WHERE id = ?').get(id) as any;
    return row ? this.mapBundle(row) : null;
  }

  private mapBundle(b: any) {
    return {
      id: b.id, name: b.name, description: b.description,
      monthlyPrice: b.monthly_price, quarterlyPrice: b.quarterly_price,
      yearlyPrice: b.yearly_price, agentIds: JSON.parse(b.agent_ids || '[]'),
      status: b.status, sortOrder: b.sort_order,
    };
  }

  /** 订阅组合包（批量订阅其中所有智能体） */
  subscribeBundle(userId: string, bundleId: string, billingCycle: string, orderId?: string) {
    const d = this.db.getDb();
    const bundle = d.prepare(`SELECT * FROM subscription_bundles WHERE id = ? AND status = 'active'`).get(bundleId) as any;
    if (!bundle) throw new Error('Bundle not found');
    const agentIds: string[] = JSON.parse(bundle.agent_ids || '[]');
    const results = agentIds.map(agentId => this.subscribe(userId, agentId, billingCycle, orderId));
    return { bundleId, subscriptions: results };
  }

  // ============ 用量追踪 ============

  /** 获取今日用量 */
  getTodayUsage(userId: string, agentId: string): number {
    const d = this.db.getDb();
    const today = new Date().toISOString().slice(0, 10);
    const row = d.prepare(`SELECT message_count FROM daily_usage WHERE user_id = ? AND agent_id = ? AND date = ?`).get(userId, agentId, today) as any;
    return row?.message_count || 0;
  }

  /** 增加用量计数 */
  incrementUsage(userId: string, agentId: string) {
    const d = this.db.getDb();
    const today = new Date().toISOString().slice(0, 10);
    const existing = d.prepare(`SELECT id, message_count FROM daily_usage WHERE user_id = ? AND agent_id = ? AND date = ?`).get(userId, agentId, today) as any;
    if (existing) {
      d.prepare(`UPDATE daily_usage SET message_count = message_count + 1 WHERE id = ?`).run(existing.id);
    } else {
      d.prepare(`INSERT INTO daily_usage (id, user_id, agent_id, date, message_count) VALUES (?, ?, ?, ?, 1)`).run(uuid(), userId, agentId, today);
    }
  }

  /** 检查用户是否可以使用智能体（订阅或免费额度内） */
  canUseAgent(userId: string, agentId: string): { allowed: boolean; reason?: string; remaining?: number } {
    const pricing = this.getAgentPricing(agentId);
    if (!pricing) return { allowed: false, reason: 'agent_not_found' };
    if (pricing.pricingType === 'free') return { allowed: true };

    if (this.hasActiveSubscription(userId, agentId)) return { allowed: true };

    // 检查免费额度
    if (pricing.dailyFreeQuota > 0) {
      const used = this.getTodayUsage(userId, agentId);
      if (used < pricing.dailyFreeQuota) {
        return { allowed: true, remaining: pricing.dailyFreeQuota - used };
      }
    }
    return { allowed: false, reason: 'quota_exceeded' };
  }

  // ============ 支付订单 ============

  /** 创建支付订单，调用对应支付渠道下单 */
  async createPaymentOrder(params: {
    userId: string; orderType: 'agent' | 'bundle'; referenceId: string;
    billingCycle: string; amount: number; originalAmount: number; paymentMethod: string;
  }) {
    const d = this.db.getDb();
    const id = uuid().replace(/-/g, '');
    const expireAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    d.prepare(`
      INSERT INTO payment_orders (id, user_id, order_type, reference_id, billing_cycle, amount, original_amount, payment_method, status, expire_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    `).run(id, params.userId, params.orderType, params.referenceId, params.billingCycle, params.amount, params.originalAmount, params.paymentMethod, expireAt);

    const description = params.orderType === 'agent' ? 'AI教师订阅' : 'AI教师组合包订阅';
    let payUrl: string | undefined;

    if (params.paymentMethod === 'wechat') {
      if (!this.wechatPay.isConfigured()) {
        d.prepare("UPDATE payment_orders SET status = 'failed' WHERE id = ?").run(id);
        throw new Error('微信支付未配置，请联系管理员');
      }
      try {
        const notifyUrl = this.config.get('WXPAY_NOTIFY_URL', '');
        const result = await this.wechatPay.createNativeOrder({
          outTradeNo: id,
          description,
          totalAmount: params.amount,
          notifyUrl,
        });
        payUrl = result.codeUrl;
      } catch (err: any) {
        d.prepare("UPDATE payment_orders SET status = 'failed' WHERE id = ?").run(id);
        throw new Error('微信支付下单失败: ' + err.message);
      }
    } else if (params.paymentMethod === 'alipay') {
      if (!this.alipay.isConfigured()) {
        d.prepare("UPDATE payment_orders SET status = 'failed' WHERE id = ?").run(id);
        throw new Error('支付宝支付未配置，请联系管理员');
      }
      try {
        const notifyUrl = this.config.get('ALIPAY_NOTIFY_URL', '');
        const amountYuan = (params.amount / 100).toFixed(2);
        const result = await this.alipay.createQrOrder({
          outTradeNo: id,
          subject: description,
          totalAmount: amountYuan,
          notifyUrl,
        });
        payUrl = result.qrCode;
      } catch (err: any) {
        d.prepare("UPDATE payment_orders SET status = 'failed' WHERE id = ?").run(id);
        throw new Error('支付宝下单失败: ' + err.message);
      }
    } else {
      d.prepare("UPDATE payment_orders SET status = 'failed' WHERE id = ?").run(id);
      throw new Error(`不支持的支付方式: ${params.paymentMethod}`);
    }

    return { orderId: id, expireAt, payUrl };
  }

  /** 完成支付（仅由支付回调内部调用） */
  completePayment(orderId: string, transactionId?: string) {
    const d = this.db.getDb();
    const order = d.prepare(`SELECT * FROM payment_orders WHERE id = ?`).get(orderId) as any;
    if (!order) throw new Error('Order not found');
    if (order.status === 'paid') return { message: '订单已支付' };
    if (order.status !== 'pending') throw new Error('Order already processed');

    d.prepare(`UPDATE payment_orders SET status = 'paid', paid_at = datetime('now') WHERE id = ?`).run(orderId);

    if (transactionId) {
      d.prepare('UPDATE payment_orders SET currency = ? WHERE id = ?').run(`CNY|${transactionId}`, orderId);
    }

    // 激活订阅
    if (order.order_type === 'agent') {
      return this.subscribe(order.user_id, order.reference_id, order.billing_cycle, orderId);
    } else {
      return this.subscribeBundle(order.user_id, order.reference_id, order.billing_cycle, orderId);
    }
  }

  /** 查询订单支付状态（主动查询支付渠道） */
  async queryPaymentStatus(orderId: string) {
    const d = this.db.getDb();
    const order = d.prepare('SELECT * FROM payment_orders WHERE id = ?').get(orderId) as any;
    if (!order) throw new Error('Order not found');

    if (order.status === 'paid') {
      return { status: 'paid', orderId };
    }

    // 检查是否过期
    if (order.expire_at && new Date(order.expire_at) < new Date()) {
      d.prepare("UPDATE payment_orders SET status = 'failed' WHERE id = ? AND status = 'pending'").run(orderId);
      return { status: 'failed', orderId };
    }

    // 微信支付主动查询
    if (order.payment_method === 'wechat' && this.wechatPay.isConfigured()) {
      try {
        const wxOrder = await this.wechatPay.queryOrder(orderId);
        if (wxOrder.tradeState === 'SUCCESS') {
          this.completePayment(orderId, wxOrder.transactionId);
          return { status: 'paid', orderId };
        }
        return { status: wxOrder.tradeState.toLowerCase(), orderId };
      } catch {
        return { status: order.status, orderId };
      }
    }

    // 支付宝主动查询
    if (order.payment_method === 'alipay' && this.alipay.isConfigured()) {
      try {
        const aliOrder = await this.alipay.queryOrder(orderId);
        if (aliOrder.tradeStatus === 'TRADE_SUCCESS' || aliOrder.tradeStatus === 'TRADE_FINISHED') {
          this.completePayment(orderId, aliOrder.tradeNo);
          return { status: 'paid', orderId };
        }
        return { status: aliOrder.tradeStatus.toLowerCase(), orderId };
      } catch {
        return { status: order.status, orderId };
      }
    }

    return { status: order.status, orderId };
  }

  /** 获取用户订单列表 */
  getUserOrders(userId: string, page = 1, pageSize = 20) {
    const d = this.db.getDb();
    const offset = (page - 1) * pageSize;
    const items = d.prepare(`SELECT * FROM payment_orders WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(userId, pageSize, offset).map(this.mapOrder);
    const total = (d.prepare(`SELECT COUNT(*) as c FROM payment_orders WHERE user_id = ?`).get(userId) as any).c;
    return { items, total, page, pageSize };
  }

  private mapOrder(row: any) {
    return {
      id: row.id,
      userId: row.user_id,
      orderType: row.order_type,
      referenceId: row.reference_id,
      billingCycle: row.billing_cycle,
      amount: row.amount,
      originalAmount: row.original_amount,
      paymentMethod: row.payment_method,
      status: row.status,
      expireAt: row.expire_at,
      paidAt: row.paid_at,
      createdAt: row.created_at,
    };
  }

  /** 清理过期订阅，将过期的 active/trial 状态改为 expired */
  cleanExpiredSubscriptions() {
    const d = this.db.getDb();
    d.prepare(`
      UPDATE agent_subscriptions SET status = 'expired'
      WHERE status IN ('active', 'trial')
        AND end_date IS NOT NULL AND end_date <= datetime('now')
    `).run();
  }

  private mapSubscription(row: any) {
    return {
      id: row.id,
      userId: row.user_id,
      agentId: row.agent_id,
      agentName: row.agent_name,
      agentAvatar: row.agent_avatar,
      billingCycle: row.billing_cycle || 'monthly',
      startDate: row.start_date,
      endDate: row.end_date,
      autoRenew: !!row.auto_renew,
      status: row.status || 'active',
      trialEndDate: row.trial_end_date,
      createdAt: row.subscribed_at,
    };
  }
}
