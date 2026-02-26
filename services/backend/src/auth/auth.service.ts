import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service';
import { v4 as uuid } from 'uuid';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private db: DatabaseService,
    private jwt: JwtService,
  ) {}

  async login(phone: string, code: string) {
    if (code !== '123456') throw new UnauthorizedException('验证码错误');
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
    if (code !== '123456') throw new UnauthorizedException('验证码错误');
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
