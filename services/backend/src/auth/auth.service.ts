import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service';
import { WechatService } from '../wechat/wechat.service';
import { SmsService } from '../sms/sms.service';
import { v4 as uuid } from 'uuid';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private db: DatabaseService,
    private jwt: JwtService,
    private wechatService: WechatService,
    private smsService: SmsService,
  ) {}

  async sendCode(phone: string) {
    const success = await this.smsService.sendCode(phone);
    if (!success) throw new Error('验证码发送失败，请稍后重试');
  }

  async login(phone: string, code: string) {
    if (!this.smsService.verifyCode(phone, code)) throw new UnauthorizedException('验证码错误或已过期');
    const d = this.db.getDb();
    let user = d.prepare('SELECT * FROM users WHERE phone = ?').get(phone) as any;
    if (!user) {
      const id = uuid();
      d.prepare('INSERT INTO users (id, phone, nickname) VALUES (?, ?, ?)').run(id, phone, '学习者');
      d.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(id);
      user = d.prepare('SELECT * FROM users WHERE id = ?').get(id);
    }
    return this.buildAuthResponse(user);
  }

  async loginByPassword(username: string, password: string) {
    const d = this.db.getDb();
    const user = d.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;
    if (!user || !user.password) throw new UnauthorizedException('用户名或密码错误');
    if (!bcrypt.compareSync(password, user.password)) throw new UnauthorizedException('用户名或密码错误');
    return this.buildAuthResponse(user);
  }

  async register(phone: string, code: string, nickname?: string) {
    if (!this.smsService.verifyCode(phone, code)) throw new UnauthorizedException('验证码错误或已过期');
    const d = this.db.getDb();
    if (d.prepare('SELECT id FROM users WHERE phone = ?').get(phone)) throw new UnauthorizedException('手机号已注册');
    const id = uuid();
    d.prepare('INSERT INTO users (id, phone, nickname) VALUES (?, ?, ?)').run(id, phone, nickname || '新用户');
    d.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(id);
    const user = d.prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
    return this.buildAuthResponse(user);
  }

  async registerByPassword(username: string, password: string, nickname?: string) {
    const d = this.db.getDb();
    if (d.prepare('SELECT id FROM users WHERE username = ?').get(username)) throw new UnauthorizedException('用户名已存在');
    const id = uuid();
    const hash = bcrypt.hashSync(password, 10);
    d.prepare('INSERT INTO users (id, username, password, nickname) VALUES (?, ?, ?, ?)').run(id, username, hash, nickname || '新用户');
    d.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(id);
    const user = d.prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
    return this.buildAuthResponse(user);
  }

  async wechatLogin(wxCode: string) {
    if (!this.wechatService.isConfigured()) {
      throw new UnauthorizedException('微信登录未配置，请联系管理员');
    }

    // 用 code 换取 access_token 和 openid
    const { accessToken, openid } = await this.wechatService.getAccessToken(wxCode);

    // 获取微信用户信息
    const wxUser = await this.wechatService.getUserInfo(accessToken, openid);

    const d = this.db.getDb();

    // 查找已绑定的用户
    let user = d.prepare('SELECT * FROM users WHERE wechat_openid = ?').get(openid) as any;

    if (!user) {
      // 首次微信登录，自动注册
      const id = uuid();
      d.prepare(
        'INSERT INTO users (id, wechat_openid, nickname, avatar) VALUES (?, ?, ?, ?)',
      ).run(id, openid, wxUser.nickname || '微信用户', wxUser.headimgurl || '');
      d.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(id);
      user = d.prepare('SELECT * FROM users WHERE id = ?').get(id);
    } else {
      // 已有用户，更新头像和昵称（如果微信端有变更）
      if (wxUser.nickname || wxUser.headimgurl) {
        d.prepare('UPDATE users SET nickname = ?, avatar = ? WHERE id = ?').run(
          wxUser.nickname || user.nickname,
          wxUser.headimgurl || user.avatar,
          user.id,
        );
        user = d.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
      }
    }

    return this.buildAuthResponse(user);
  }

  getProfile(userId: string) {
    const d = this.db.getDb();
    const user = d.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
    if (!user) return null;
    return this.mapUser(user);
  }

  updateProfile(userId: string, updates: { nickname?: string; avatar?: string; currentStage?: string; targetExam?: string }) {
    const d = this.db.getDb();
    const sets: string[] = [];
    const vals: any[] = [];
    if (updates.nickname !== undefined) { sets.push('nickname = ?'); vals.push(updates.nickname); }
    if (updates.avatar !== undefined) { sets.push('avatar = ?'); vals.push(updates.avatar); }
    if (updates.currentStage !== undefined) { sets.push('current_stage = ?'); vals.push(updates.currentStage); }
    if (updates.targetExam !== undefined) { sets.push('target_exam = ?'); vals.push(updates.targetExam); }
    if (sets.length === 0) return this.getProfile(userId);
    vals.push(userId);
    d.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    return this.getProfile(userId);
  }

  // ============ 管理员用户管理 ============

  getUsers(page = 1, pageSize = 20, keyword?: string) {
    const d = this.db.getDb();
    const offset = (page - 1) * pageSize;
    let where = '1=1';
    const params: any[] = [];
    if (keyword) {
      where = "(nickname LIKE ? OR phone LIKE ? OR username LIKE ?)";
      const kw = `%${keyword}%`;
      params.push(kw, kw, kw);
    }
    const total = (d.prepare(`SELECT COUNT(*) as c FROM users WHERE ${where}`).get(...params) as any).c;
    const items = d.prepare(`SELECT * FROM users WHERE ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset).map(this.mapUser);
    return { items, total, page, pageSize };
  }

  toggleUserStatus(userId: string, role: string) {
    const d = this.db.getDb();
    d.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, userId);
    return this.getProfile(userId);
  }

  deleteUser(userId: string): boolean {
    const d = this.db.getDb();
    d.prepare('DELETE FROM user_settings WHERE user_id = ?').run(userId);
    d.prepare('DELETE FROM agent_subscriptions WHERE user_id = ?').run(userId);
    d.prepare('DELETE FROM messages WHERE conversation_id IN (SELECT id FROM conversations WHERE user_id = ?)').run(userId);
    d.prepare('DELETE FROM conversations WHERE user_id = ?').run(userId);
    d.prepare('DELETE FROM daily_usage WHERE user_id = ?').run(userId);
    d.prepare('DELETE FROM payment_orders WHERE user_id = ?').run(userId);
    const r = d.prepare('DELETE FROM users WHERE id = ?').run(userId);
    return r.changes > 0;
  }

  getUserStats(userId: string) {
    const d = this.db.getDb();
    const convCount = (d.prepare('SELECT COUNT(*) as c FROM conversations WHERE user_id = ?').get(userId) as any).c;
    const msgCount = (d.prepare('SELECT COUNT(*) as c FROM messages WHERE conversation_id IN (SELECT id FROM conversations WHERE user_id = ?)').get(userId) as any).c;
    const subCount = (d.prepare("SELECT COUNT(*) as c FROM agent_subscriptions WHERE user_id = ? AND status IN ('active','trial')").get(userId) as any).c;
    return { conversations: convCount, messages: msgCount, activeSubscriptions: subCount };
  }

  private buildAuthResponse(user: any) {
    const d = this.db.getDb();
    const token = this.jwt.sign({ sub: user.id, role: user.role || 'user' });
    const settings = d.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(user.id);
    return { token, user: this.mapUser(user), settings: this.mapSettings(settings) };
  }

  private mapUser(row: any) {
    return {
      id: row.id, phone: row.phone, username: row.username, nickname: row.nickname,
      avatar: row.avatar, role: row.role || 'user',
      currentStage: row.current_stage, targetExam: row.target_exam, createdAt: row.created_at,
    };
  }

  private mapSettings(row: any) {
    if (!row) return null;
    return {
      theme: row.theme, language: row.language, fontSize: row.font_size,
      searchEnabled: !!row.search_enabled, memoryEnabled: !!row.memory_enabled,
      contentRecommendation: !!row.content_recommendation,
      notificationEnabled: !!row.notification_enabled, studyReminder: !!row.study_reminder,
      reminderTime: row.reminder_time, autoPlayAudio: !!row.auto_play_audio,
    };
  }
}
