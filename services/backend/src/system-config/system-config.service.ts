import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class SystemConfigService {
  constructor(private db: DatabaseService) {}

  /** 获取所有配置 */
  getAll(): Record<string, any> {
    const rows = this.db.getDb().prepare('SELECT key, value FROM system_config').all() as any[];
    const result: Record<string, any> = {};
    for (const row of rows) {
      try { result[row.key] = JSON.parse(row.value); } catch { result[row.key] = row.value; }
    }
    return result;
  }

  /** 获取单个配置 */
  get(key: string): any {
    const row = this.db.getDb().prepare('SELECT value FROM system_config WHERE key = ?').get(key) as any;
    if (!row) return null;
    try { return JSON.parse(row.value); } catch { return row.value; }
  }

  /** 设置单个配置 */
  set(key: string, value: any) {
    const d = this.db.getDb();
    const json = typeof value === 'string' ? value : JSON.stringify(value);
    const existing = d.prepare('SELECT key FROM system_config WHERE key = ?').get(key);
    if (existing) {
      d.prepare("UPDATE system_config SET value = ?, updated_at = datetime('now') WHERE key = ?").run(json, key);
    } else {
      d.prepare('INSERT INTO system_config (key, value) VALUES (?, ?)').run(key, json);
    }
    return this.get(key);
  }

  /** 批量设置配置 */
  setMany(configs: Record<string, any>) {
    const d = this.db.getDb();
    const tx = d.transaction(() => {
      for (const [key, value] of Object.entries(configs)) {
        this.set(key, value);
      }
    });
    tx();
    return this.getAll();
  }

  /** 删除配置 */
  delete(key: string): boolean {
    const r = this.db.getDb().prepare('DELETE FROM system_config WHERE key = ?').run(key);
    return r.changes > 0;
  }
}
