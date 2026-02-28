import { Controller, Get, Post, Put, Delete, Param, Body, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { JwtGuard } from '../auth/jwt.guard';
import { AdminGuard } from '../auth/admin.guard';
import { CurrentUser } from '../auth/user.decorator';
import { SubscriptionService } from './subscription.service';
import { WechatPayService } from '../payment/wechat-pay.service';
import { AlipayService } from '../payment/alipay.service';

@Controller()
export class SubscriptionController {
  constructor(
    private readonly svc: SubscriptionService,
    private readonly wechatPay: WechatPayService,
    private readonly alipay: AlipayService,
  ) {}

  // ============ 智能体定价 ============

  @Get('agents/:id/pricing')
  getAgentPricing(@Param('id') id: string) {
    const data = this.svc.getAgentPricing(id);
    return { code: 0, message: 'ok', data };
  }

  @Put('agents/:id/pricing')
  @UseGuards(AdminGuard)
  updateAgentPricing(@Param('id') id: string, @Body() body: any) {
    this.svc.updateAgentPricing(id, body);
    return { code: 0, message: 'ok', data: null };
  }

  // ============ 组合包 ============

  @Get('bundles')
  getBundles() {
    return { code: 0, message: 'ok', data: this.svc.getBundles() };
  }

  @Get('bundles/admin')
  @UseGuards(AdminGuard)
  getAllBundles() {
    return { code: 0, message: 'ok', data: this.svc.getAllBundles() };
  }

  @Post('bundles')
  @UseGuards(AdminGuard)
  createBundle(@Body() body: Record<string, any>) {
    const data = this.svc.createBundle(body);
    return { code: 0, message: '创建成功', data };
  }

  @Put('bundles/:id')
  @UseGuards(AdminGuard)
  updateBundle(@Param('id') id: string, @Body() body: Record<string, any>) {
    const data = this.svc.updateBundle(id, body);
    if (!data) return { code: 404, message: 'Bundle not found', data: null };
    return { code: 0, message: '更新成功', data };
  }

  @Delete('bundles/:id')
  @UseGuards(AdminGuard)
  deleteBundle(@Param('id') id: string) {
    const ok = this.svc.deleteBundle(id);
    if (!ok) return { code: 404, message: 'Bundle not found', data: null };
    return { code: 0, message: '已删除', data: null };
  }

  // ============ 订阅管理 ============

  @Get('subscription/my')
  @UseGuards(JwtGuard)
  getMySubscriptions(@CurrentUser('sub') userId: string) {
    return { code: 0, message: 'ok', data: this.svc.getUserSubscriptions(userId) };
  }

  @Get('subscription/check/:agentId')
  @UseGuards(JwtGuard)
  checkAccess(@CurrentUser('sub') userId: string, @Param('agentId') agentId: string) {
    return { code: 0, message: 'ok', data: this.svc.canUseAgent(userId, agentId) };
  }

  @Post('subscription/subscribe')
  @UseGuards(JwtGuard)
  subscribe(
    @CurrentUser('sub') userId: string,
    @Body() body: { agentId: string; billingCycle: string },
  ) {
    const data = this.svc.subscribe(userId, body.agentId, body.billingCycle);
    return { code: 0, message: 'ok', data };
  }

  @Post('subscription/subscribe-bundle')
  @UseGuards(JwtGuard)
  subscribeBundle(
    @CurrentUser('sub') userId: string,
    @Body() body: { bundleId: string; billingCycle: string },
  ) {
    const data = this.svc.subscribeBundle(userId, body.bundleId, body.billingCycle);
    return { code: 0, message: 'ok', data };
  }

  @Post('subscription/trial')
  @UseGuards(JwtGuard)
  startTrial(
    @CurrentUser('sub') userId: string,
    @Body() body: { agentId: string },
  ) {
    const data = this.svc.startTrial(userId, body.agentId);
    return { code: 0, message: 'ok', data };
  }

  @Post('subscription/cancel/:id')
  @UseGuards(JwtGuard)
  cancelAutoRenew(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    this.svc.cancelAutoRenew(userId, id);
    return { code: 0, message: 'ok', data: null };
  }

  @Post('subscription/unsubscribe/:id')
  @UseGuards(JwtGuard)
  cancelSubscription(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    this.svc.cancelSubscription(userId, id);
    return { code: 0, message: 'ok', data: null };
  }

  // ============ 支付 ============

  @Post('payment/create')
  @UseGuards(JwtGuard)
  async createPaymentOrder(
    @CurrentUser('sub') userId: string,
    @Body() body: {
      orderType: 'agent' | 'bundle'; referenceId: string;
      billingCycle: string; amount: number; originalAmount: number; paymentMethod: string;
    },
  ) {
    try {
      const data = await this.svc.createPaymentOrder({ userId, ...body });
      return { code: 0, message: 'ok', data };
    } catch (err: any) {
      return { code: 500, message: err.message || '创建订单失败', data: null };
    }
  }

  @Get('payment/status/:orderId')
  @UseGuards(JwtGuard)
  async queryPaymentStatus(@Param('orderId') orderId: string) {
    try {
      const data = await this.svc.queryPaymentStatus(orderId);
      return { code: 0, message: 'ok', data };
    } catch (err: any) {
      return { code: 500, message: err.message, data: null };
    }
  }

  /** 微信支付回调通知（无需鉴权） */
  @Post('payment/notify/wechat')
  async wechatPayNotify(@Req() req: Request & { rawBody?: Buffer }, @Res() res: Response) {
    try {
      const headers = req.headers as Record<string, string>;
      const rawBodyStr = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body);
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const notification = this.wechatPay.parseNotification(headers, body, rawBodyStr);

      if (notification.tradeState === 'SUCCESS') {
        this.svc.completePayment(notification.outTradeNo, notification.transactionId);
      }

      res.status(200).json({ code: 'SUCCESS', message: '成功' });
    } catch (err: any) {
      console.error('微信支付回调处理失败:', err.message);
      res.status(500).json({ code: 'FAIL', message: err.message });
    }
  }

  /** 支付宝回调通知（无需鉴权） */
  @Post('payment/notify/alipay')
  async alipayNotify(@Req() req: Request, @Res() res: Response) {
    try {
      const params = req.body as Record<string, string>;
      const notification = this.alipay.parseNotification(params);

      if (notification.tradeStatus === 'TRADE_SUCCESS' || notification.tradeStatus === 'TRADE_FINISHED') {
        this.svc.completePayment(notification.outTradeNo, notification.tradeNo);
      }

      res.status(200).send('success');
    } catch (err: any) {
      console.error('支付宝回调处理失败:', err.message);
      res.status(200).send('fail');
    }
  }

  @Get('payment/orders')
  @UseGuards(JwtGuard)
  getMyOrders(
    @CurrentUser('sub') userId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const data = this.svc.getUserOrders(userId, Number(page) || 1, Number(pageSize) || 20);
    return { code: 0, message: 'ok', data };
  }

  // ============ 用量 ============

  @Get('usage/today/:agentId')
  @UseGuards(JwtGuard)
  getTodayUsage(@CurrentUser('sub') userId: string, @Param('agentId') agentId: string) {
    const used = this.svc.getTodayUsage(userId, agentId);
    const pricing = this.svc.getAgentPricing(agentId);
    return {
      code: 0, message: 'ok',
      data: { used, quota: pricing?.dailyFreeQuota || 0, remaining: Math.max(0, (pricing?.dailyFreeQuota || 0) - used) },
    };
  }
}
