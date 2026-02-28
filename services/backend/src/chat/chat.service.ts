import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { v4 as uuid } from 'uuid';

@Injectable()
export class ChatService {
  constructor(private db: DatabaseService) {}

  getConversations(userId: string) {
    return this.db.getDb().prepare(
      `SELECT c.*, a.name as agent_name FROM conversations c
       LEFT JOIN agents a ON c.agent_id = a.id
       WHERE c.user_id = ? ORDER BY c.updated_at DESC`,
    ).all(userId).map(this.mapConversation);
  }

  createConversation(userId: string, agentId: string, title?: string) {
    const d = this.db.getDb();
    const id = uuid();
    d.prepare(
      'INSERT INTO conversations (id, user_id, agent_id, title) VALUES (?, ?, ?, ?)',
    ).run(id, userId, agentId, title || '新对话');
    const row = d.prepare(
      `SELECT c.*, a.name as agent_name FROM conversations c
       LEFT JOIN agents a ON c.agent_id = a.id WHERE c.id = ?`,
    ).get(id);
    return this.mapConversation(row);
  }

  getConversationById(conversationId: string, userId: string) {
    const d = this.db.getDb();
    const row = d.prepare(
      `SELECT c.*, a.name as agent_name FROM conversations c
       LEFT JOIN agents a ON c.agent_id = a.id
       WHERE c.id = ? AND c.user_id = ?`,
    ).get(conversationId, userId);
    return row ? this.mapConversation(row) : null;
  }

  findActiveConversation(userId: string, agentId: string) {
    const d = this.db.getDb();
    const row = d.prepare(
      `SELECT c.*, a.name as agent_name FROM conversations c
       LEFT JOIN agents a ON c.agent_id = a.id
       WHERE c.user_id = ? AND c.agent_id = ?
       ORDER BY c.updated_at DESC LIMIT 1`,
    ).get(userId, agentId);
    return row ? this.mapConversation(row) : null;
  }

  clearConversations(userId: string) {
    const d = this.db.getDb();
    d.prepare('DELETE FROM messages WHERE conversation_id IN (SELECT id FROM conversations WHERE user_id = ?)').run(userId);
    d.prepare('DELETE FROM conversations WHERE user_id = ?').run(userId);
  }

  getMessages(conversationId: string, userId: string) {
    const d = this.db.getDb();
    const conv = d.prepare('SELECT id FROM conversations WHERE id = ? AND user_id = ?').get(conversationId, userId);
    if (!conv) return null;
    return d.prepare(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
    ).all(conversationId).map(this.mapMessage);
  }

  addMessage(conversationId: string, role: string, content: string) {
    const d = this.db.getDb();
    const id = uuid();
    d.prepare(
      'INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)',
    ).run(id, conversationId, role, content);
    // 更新对话的 last_message 和 updated_at
    const preview = content.length > 50 ? content.slice(0, 50) + '...' : content;
    d.prepare(
      "UPDATE conversations SET last_message = ?, updated_at = datetime('now') WHERE id = ?",
    ).run(preview, conversationId);
    return { id, conversationId, role, content, createdAt: new Date().toISOString() };
  }

  private mapConversation(row: any) {
    return {
      id: row.id, userId: row.user_id, agentId: row.agent_id,
      agentName: row.agent_name || '', title: row.title,
      lastMessage: row.last_message, updatedAt: row.updated_at, createdAt: row.created_at,
    };
  }

  private mapMessage(row: any) {
    return {
      id: row.id, conversationId: row.conversation_id, role: row.role,
      contentType: row.content_type, content: row.content,
      metadata: JSON.parse(row.metadata || '{}'), createdAt: row.created_at,
    };
  }

  // ---- 管理员接口 ----

  /** 获取所有对话（分页、可按智能体/用户筛选） */
  getConversationsAdmin(params: { page?: number; pageSize?: number; agentId?: string; userId?: string; keyword?: string }) {
    const d = this.db.getDb();
    const { page = 1, pageSize = 20, agentId, userId, keyword } = params;
    const conditions: string[] = [];
    const values: any[] = [];

    if (agentId) { conditions.push('c.agent_id = ?'); values.push(agentId); }
    if (userId) { conditions.push('c.user_id = ?'); values.push(userId); }
    if (keyword) { conditions.push('(c.title LIKE ? OR c.last_message LIKE ?)'); values.push(`%${keyword}%`, `%${keyword}%`); }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const total = (d.prepare(`SELECT COUNT(*) as c FROM conversations c ${where}`).get(...values) as any).c;
    const offset = (page - 1) * pageSize;
    const rows = d.prepare(
      `SELECT c.*, a.name as agent_name, u.nickname as user_name
       FROM conversations c
       LEFT JOIN agents a ON c.agent_id = a.id
       LEFT JOIN users u ON c.user_id = u.id
       ${where} ORDER BY c.updated_at DESC LIMIT ? OFFSET ?`,
    ).all(...values, pageSize, offset);

    return {
      items: rows.map((row: any) => ({
        ...this.mapConversation(row),
        userName: row.user_name || '未知用户',
      })),
      total,
      page,
      pageSize,
    };
  }

  /** 管理员获取对话消息（不校验 userId） */
  getMessagesAdmin(conversationId: string) {
    const d = this.db.getDb();
    return d.prepare(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
    ).all(conversationId).map(this.mapMessage);
  }

  /** 获取用量统计概览 */
  getUsageStats() {
    const d = this.db.getDb();
    const today = new Date().toISOString().slice(0, 10);
    const last7 = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    const last30 = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

    const totalConversations = (d.prepare('SELECT COUNT(*) as c FROM conversations').get() as any).c;
    const totalMessages = (d.prepare('SELECT COUNT(*) as c FROM messages').get() as any).c;
    const todayMessages = (d.prepare("SELECT COUNT(*) as c FROM messages WHERE created_at >= ?").get(today) as any).c;
    const activeUsersToday = (d.prepare("SELECT COUNT(DISTINCT user_id) as c FROM conversations WHERE updated_at >= ?").get(today) as any).c;

    // 最近 7 天每日消息量
    const dailyMessages = d.prepare(
      `SELECT date(created_at) as date, COUNT(*) as count FROM messages
       WHERE created_at >= ? GROUP BY date(created_at) ORDER BY date ASC`,
    ).all(last7) as any[];

    // 最近 30 天每日消息量
    const monthlyMessages = d.prepare(
      `SELECT date(created_at) as date, COUNT(*) as count FROM messages
       WHERE created_at >= ? GROUP BY date(created_at) ORDER BY date ASC`,
    ).all(last30) as any[];

    // 各智能体消息量排行
    const agentRanking = d.prepare(
      `SELECT a.name, a.id as agent_id, COUNT(m.id) as message_count
       FROM messages m
       JOIN conversations c ON m.conversation_id = c.id
       JOIN agents a ON c.agent_id = a.id
       GROUP BY c.agent_id ORDER BY message_count DESC LIMIT 10`,
    ).all() as any[];

    return {
      totalConversations,
      totalMessages,
      todayMessages,
      activeUsersToday,
      dailyMessages,
      monthlyMessages,
      agentRanking,
    };
  }
}
