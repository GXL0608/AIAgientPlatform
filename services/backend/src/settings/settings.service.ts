import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

const FIELD_MAP: Record<string, string> = {
  theme: 'theme',
  language: 'language',
  fontSize: 'font_size',
  searchEnabled: 'search_enabled',
  memoryEnabled: 'memory_enabled',
  contentRecommendation: 'content_recommendation',
  notificationEnabled: 'notification_enabled',
  studyReminder: 'study_reminder',
  reminderTime: 'reminder_time',
  autoPlayAudio: 'auto_play_audio',
};

@Injectable()
export class SettingsService {
  constructor(private db: DatabaseService) {}

  getSettings(userId: string) {
    const row = this.db.getDb()
      .prepare('SELECT * FROM user_settings WHERE user_id = ?')
      .get(userId) as any;
    if (!row) return null;
    return this.mapRow(row);
  }

  updateSettings(userId: string, updates: Record<string, unknown>) {
    const d = this.db.getDb();
    const sets: string[] = [];
    const vals: any[] = [];
    for (const [key, val] of Object.entries(updates)) {
      const col = FIELD_MAP[key];
      if (!col) continue;
      const dbVal = typeof val === 'boolean' ? (val ? 1 : 0) : val;
      sets.push(`${col} = ?`);
      vals.push(dbVal);
    }
    if (sets.length === 0) return this.getSettings(userId);
    vals.push(userId);
    d.prepare(`UPDATE user_settings SET ${sets.join(', ')} WHERE user_id = ?`).run(...vals);
    return this.getSettings(userId);
  }

  private mapRow(row: any) {
    return {
      theme: row.theme,
      language: row.language,
      fontSize: row.font_size,
      searchEnabled: !!row.search_enabled,
      memoryEnabled: !!row.memory_enabled,
      contentRecommendation: !!row.content_recommendation,
      notificationEnabled: !!row.notification_enabled,
      studyReminder: !!row.study_reminder,
      reminderTime: row.reminder_time,
      autoPlayAudio: !!row.auto_play_audio,
    };
  }
}
