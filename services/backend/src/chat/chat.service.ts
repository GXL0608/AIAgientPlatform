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
}
