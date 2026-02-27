import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { v4 as uuid } from 'uuid';

@Injectable()
export class AgentsService {
  constructor(private db: DatabaseService) {}

  findAll(stage?: string, subject?: string) {
    const d = this.db.getDb();
    let sql = 'SELECT * FROM agents WHERE is_published = 1';
    const params: any[] = [];
    if (stage) { sql += ' AND stage = ?'; params.push(stage); }
    if (subject) { sql += ' AND subject = ?'; params.push(subject); }
    return d.prepare(sql).all(...params).map(this.mapAgent);
  }

  findAllAdmin() {
    return this.db.getDb().prepare('SELECT * FROM agents ORDER BY created_at').all().map(this.mapAgent);
  }

  findById(id: string) {
    const row = this.db.getDb().prepare('SELECT * FROM agents WHERE id = ?').get(id);
    return row ? this.mapAgent(row) : null;
  }

  create(config: Record<string, any>) {
    const d = this.db.getDb();
    const id = config.id || 'agent_' + uuid().slice(0, 8);
    d.prepare(
      `INSERT INTO agents (id, name, avatar, stage, subject, target_exam, capabilities, system_prompt, teaching_style, model_routing, url, jump_method, is_published, pricing_type, monthly_price, quarterly_price, yearly_price, trial_days, daily_free_quota)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id, config.name || '新AI老师', config.avatar || '', config.stage || 'junior_high',
      config.subject || 'english', config.targetExam || 'none',
      JSON.stringify(config.capabilities || ['dialogue']),
      config.systemPrompt || '', config.teachingStyle || '',
      JSON.stringify(config.modelRouting || { dialogue: 'claude-sonnet' }),
      config.url || '', config.jumpMethod || 'new_tab', 0,
      config.pricingType || 'free', config.monthlyPrice || 0,
      config.quarterlyPrice || 0, config.yearlyPrice || 0,
      config.trialDays || 0, config.dailyFreeQuota || 0,
    );
    return this.findById(id);
  }

  update(id: string, updates: Record<string, any>) {
    const d = this.db.getDb();
    const existing = d.prepare('SELECT id FROM agents WHERE id = ?').get(id);
    if (!existing) return null;
    const sets: string[] = [];
    const vals: any[] = [];
    const fieldMap: Record<string, string> = {
      name: 'name', avatar: 'avatar', stage: 'stage', subject: 'subject',
      targetExam: 'target_exam', systemPrompt: 'system_prompt',
      teachingStyle: 'teaching_style', url: 'url', jumpMethod: 'jump_method',
      pricingType: 'pricing_type', monthlyPrice: 'monthly_price',
      quarterlyPrice: 'quarterly_price', yearlyPrice: 'yearly_price',
      trialDays: 'trial_days', dailyFreeQuota: 'daily_free_quota',
    };
    for (const [key, col] of Object.entries(fieldMap)) {
      if (updates[key] !== undefined) { sets.push(`${col} = ?`); vals.push(updates[key]); }
    }
    if (updates.capabilities) { sets.push('capabilities = ?'); vals.push(JSON.stringify(updates.capabilities)); }
    if (updates.modelRouting) { sets.push('model_routing = ?'); vals.push(JSON.stringify(updates.modelRouting)); }
    if (sets.length === 0) return this.findById(id);
    vals.push(id);
    d.prepare(`UPDATE agents SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    return this.findById(id);
  }

  delete(id: string): boolean {
    const r = this.db.getDb().prepare('DELETE FROM agents WHERE id = ?').run(id);
    return r.changes > 0;
  }

  publish(id: string): boolean {
    const r = this.db.getDb().prepare('UPDATE agents SET is_published = 1 WHERE id = ?').run(id);
    return r.changes > 0;
  }

  unpublish(id: string): boolean {
    const r = this.db.getDb().prepare('UPDATE agents SET is_published = 0 WHERE id = ?').run(id);
    return r.changes > 0;
  }

  isPublished(id: string): boolean {
    const row = this.db.getDb().prepare('SELECT is_published FROM agents WHERE id = ?').get(id) as any;
    return row ? !!row.is_published : false;
  }

  // --- 订阅 ---
  subscribe(userId: string, agentId: string) {
    const d = this.db.getDb();
    const agent = d.prepare('SELECT id FROM agents WHERE id = ?').get(agentId);
    if (!agent) return false;
    try {
      d.prepare('INSERT INTO agent_subscriptions (id, user_id, agent_id) VALUES (?, ?, ?)').run(uuid(), userId, agentId);
      return true;
    } catch { return false; } // UNIQUE constraint = already subscribed
  }

  unsubscribe(userId: string, agentId: string): boolean {
    const r = this.db.getDb().prepare('DELETE FROM agent_subscriptions WHERE user_id = ? AND agent_id = ?').run(userId, agentId);
    return r.changes > 0;
  }

  getSubscribed(userId: string) {
    return this.db.getDb().prepare(
      `SELECT a.* FROM agents a JOIN agent_subscriptions s ON a.id = s.agent_id WHERE s.user_id = ? ORDER BY s.subscribed_at DESC`,
    ).all(userId).map(this.mapAgent);
  }

  isSubscribed(userId: string, agentId: string): boolean {
    const row = this.db.getDb().prepare('SELECT id FROM agent_subscriptions WHERE user_id = ? AND agent_id = ?').get(userId, agentId);
    return !!row;
  }

  private mapAgent(row: any) {
    return {
      id: row.id, name: row.name, avatar: row.avatar, stage: row.stage,
      subject: row.subject, targetExam: row.target_exam,
      capabilities: JSON.parse(row.capabilities || '[]'),
      systemPrompt: row.system_prompt, teachingStyle: row.teaching_style,
      modelRouting: JSON.parse(row.model_routing || '{}'),
      url: row.url || '', jumpMethod: row.jump_method || 'new_tab',
      isPublished: !!row.is_published, createdAt: row.created_at,
      pricingType: row.pricing_type || 'free',
      monthlyPrice: row.monthly_price || 0,
      quarterlyPrice: row.quarterly_price || 0,
      yearlyPrice: row.yearly_price || 0,
      trialDays: row.trial_days || 0,
      dailyFreeQuota: row.daily_free_quota || 0,
    };
  }
}
