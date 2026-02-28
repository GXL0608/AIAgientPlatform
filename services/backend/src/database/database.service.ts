import { Injectable, OnModuleInit } from '@nestjs/common';
import Database from 'better-sqlite3';
import { v4 as uuid } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class DatabaseService implements OnModuleInit {
  private db!: Database.Database;

  onModuleInit() {
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    this.db = new Database(path.join(dataDir, 'edu.db'));
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.createTables();
    this.migrate();
    this.seedAgents();
    this.seedAdmin();
    this.seedSystemConfig();
  }

  getDb(): Database.Database {
    return this.db;
  }

  private createTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        phone TEXT UNIQUE,
        username TEXT UNIQUE,
        password TEXT,
        nickname TEXT NOT NULL DEFAULT '学习者',
        avatar TEXT DEFAULT '',
        role TEXT NOT NULL DEFAULT 'user',
        current_stage TEXT,
        target_exam TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS user_settings (
        user_id TEXT PRIMARY KEY REFERENCES users(id),
        theme TEXT DEFAULT 'system',
        language TEXT DEFAULT 'zh-CN',
        font_size TEXT DEFAULT 'medium',
        search_enabled INTEGER DEFAULT 1,
        memory_enabled INTEGER DEFAULT 1,
        content_recommendation INTEGER DEFAULT 1,
        notification_enabled INTEGER DEFAULT 1,
        study_reminder INTEGER DEFAULT 1,
        reminder_time TEXT DEFAULT '20:00',
        auto_play_audio INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS agents (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        avatar TEXT DEFAULT '',
        stage TEXT NOT NULL,
        subject TEXT NOT NULL,
        target_exam TEXT DEFAULT 'none',
        capabilities TEXT NOT NULL DEFAULT '[]',
        system_prompt TEXT DEFAULT '',
        knowledge_base_ids TEXT DEFAULT '[]',
        quiz_bank_id TEXT DEFAULT '',
        teaching_style TEXT DEFAULT '',
        model_routing TEXT DEFAULT '{}',
        url TEXT DEFAULT '',
        jump_method TEXT DEFAULT 'new_tab',
        is_published INTEGER DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS agent_subscriptions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id),
        agent_id TEXT NOT NULL REFERENCES agents(id),
        subscribed_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(user_id, agent_id)
      );

      CREATE TABLE IF NOT EXISTS conversations (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id),
        agent_id TEXT NOT NULL REFERENCES agents(id),
        title TEXT DEFAULT '新对话',
        last_message TEXT DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL REFERENCES conversations(id),
        role TEXT NOT NULL,
        content_type TEXT DEFAULT 'text',
        content TEXT NOT NULL,
        metadata TEXT DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id, updated_at);
`);
  }

  private migrate() {
    // Add columns if they don't exist (for existing DBs)
    const userCols = this.db.prepare("PRAGMA table_info(users)").all().map((c: any) => c.name);
    if (!userCols.includes('username')) this.db.exec("ALTER TABLE users ADD COLUMN username TEXT UNIQUE");
    if (!userCols.includes('password')) this.db.exec("ALTER TABLE users ADD COLUMN password TEXT");
    if (!userCols.includes('role')) this.db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'");

    if (!userCols.includes('wechat_openid')) {
      this.db.exec("ALTER TABLE users ADD COLUMN wechat_openid TEXT");
      this.db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_wechat_openid ON users(wechat_openid)");
    }

    const agentCols = this.db.prepare("PRAGMA table_info(agents)").all().map((c: any) => c.name);
    if (!agentCols.includes('url')) this.db.exec("ALTER TABLE agents ADD COLUMN url TEXT DEFAULT ''");
    if (!agentCols.includes('jump_method')) this.db.exec("ALTER TABLE agents ADD COLUMN jump_method TEXT DEFAULT 'new_tab'");
    // 智能体定价字段
    if (!agentCols.includes('pricing_type')) this.db.exec("ALTER TABLE agents ADD COLUMN pricing_type TEXT DEFAULT 'free'");
    if (!agentCols.includes('monthly_price')) this.db.exec("ALTER TABLE agents ADD COLUMN monthly_price INTEGER DEFAULT 0");
    if (!agentCols.includes('quarterly_price')) this.db.exec("ALTER TABLE agents ADD COLUMN quarterly_price INTEGER DEFAULT 0");
    if (!agentCols.includes('yearly_price')) this.db.exec("ALTER TABLE agents ADD COLUMN yearly_price INTEGER DEFAULT 0");
    if (!agentCols.includes('trial_days')) this.db.exec("ALTER TABLE agents ADD COLUMN trial_days INTEGER DEFAULT 0");
    if (!agentCols.includes('daily_free_quota')) this.db.exec("ALTER TABLE agents ADD COLUMN daily_free_quota INTEGER DEFAULT 0");
    // 智能体扩展配置字段
    if (!agentCols.includes('description')) this.db.exec("ALTER TABLE agents ADD COLUMN description TEXT DEFAULT ''");
    if (!agentCols.includes('welcome_message')) this.db.exec("ALTER TABLE agents ADD COLUMN welcome_message TEXT DEFAULT ''");
    if (!agentCols.includes('temperature')) this.db.exec("ALTER TABLE agents ADD COLUMN temperature REAL DEFAULT 0.7");
    if (!agentCols.includes('max_tokens')) this.db.exec("ALTER TABLE agents ADD COLUMN max_tokens INTEGER DEFAULT 2048");
    if (!agentCols.includes('max_history')) this.db.exec("ALTER TABLE agents ADD COLUMN max_history INTEGER DEFAULT 20");
    if (!agentCols.includes('sort_order')) this.db.exec("ALTER TABLE agents ADD COLUMN sort_order INTEGER DEFAULT 0");

    // 智能体订阅扩展字段
    const subCols = this.db.prepare("PRAGMA table_info(agent_subscriptions)").all().map((c: any) => c.name);
    if (!subCols.includes('billing_cycle')) this.db.exec("ALTER TABLE agent_subscriptions ADD COLUMN billing_cycle TEXT DEFAULT 'monthly'");
    if (!subCols.includes('start_date')) this.db.exec("ALTER TABLE agent_subscriptions ADD COLUMN start_date TEXT");
    if (!subCols.includes('end_date')) this.db.exec("ALTER TABLE agent_subscriptions ADD COLUMN end_date TEXT");
    if (!subCols.includes('auto_renew')) this.db.exec("ALTER TABLE agent_subscriptions ADD COLUMN auto_renew INTEGER DEFAULT 1");
    if (!subCols.includes('status')) this.db.exec("ALTER TABLE agent_subscriptions ADD COLUMN status TEXT DEFAULT 'active'");
    if (!subCols.includes('trial_end_date')) this.db.exec("ALTER TABLE agent_subscriptions ADD COLUMN trial_end_date TEXT");

    // 组合包表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS subscription_bundles (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT DEFAULT '',
        monthly_price INTEGER NOT NULL DEFAULT 0,
        quarterly_price INTEGER DEFAULT 0,
        yearly_price INTEGER DEFAULT 0,
        agent_ids TEXT NOT NULL DEFAULT '[]',
        status TEXT DEFAULT 'active',
        sort_order INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS payment_orders (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id),
        order_type TEXT NOT NULL,
        reference_id TEXT NOT NULL,
        billing_cycle TEXT NOT NULL DEFAULT 'monthly',
        amount INTEGER NOT NULL,
        original_amount INTEGER DEFAULT 0,
        currency TEXT DEFAULT 'CNY',
        payment_method TEXT,
        status TEXT DEFAULT 'pending',
        created_at TEXT DEFAULT (datetime('now')),
        paid_at TEXT,
        expire_at TEXT
      );

      CREATE TABLE IF NOT EXISTS daily_usage (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        agent_id TEXT NOT NULL,
        date TEXT NOT NULL,
        message_count INTEGER DEFAULT 0,
        UNIQUE(user_id, agent_id, date)
      );

      CREATE INDEX IF NOT EXISTS idx_payment_orders_user ON payment_orders(user_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_daily_usage_lookup ON daily_usage(user_id, agent_id, date);

      CREATE TABLE IF NOT EXISTS system_config (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
  }

  private seedAdmin() {
    const d = this.db;
    const existing = d.prepare("SELECT id FROM users WHERE username = 'admin'").get();
    if (existing) return;
    const bcrypt = require('bcryptjs');
    const id = require('uuid').v4();
    const hash = bcrypt.hashSync('admin123', 10);
    d.prepare('INSERT INTO users (id, username, password, nickname, role) VALUES (?, ?, ?, ?, ?)').run(id, 'admin', hash, '管理员', 'admin');
    d.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(id);
  }

  private seedAgents() {
    const count = this.db.prepare('SELECT COUNT(*) as c FROM agents').get() as any;
    if (count.c > 0) return;

    const insert = this.db.prepare(
      `INSERT INTO agents (id, name, avatar, stage, subject, target_exam, capabilities, system_prompt, teaching_style, model_routing, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    );

    const agents = [
      {
        id: 'primary-english', name: '小学英语老师', avatar: '', stage: 'primary', subject: 'english',
        targetExam: 'none', capabilities: ['dialogue', 'quiz', 'oral_practice'],
        systemPrompt: '你是一位小学英语老师，教学风格活泼有趣，善于用游戏和故事激发孩子学习兴趣。',
        teachingStyle: '趣味互动，寓教于乐',
        modelRouting: { dialogue: 'claude-sonnet', quiz: 'deepseek' },
      },
      {
        id: 'junior-english', name: '初中英语老师', avatar: '', stage: 'junior_high', subject: 'english',
        targetExam: 'zhongkao', capabilities: ['dialogue', 'quiz', 'essay_review', 'oral_practice'],
        systemPrompt: '你是一位初中英语老师，专注中考英语备考，擅长语法讲解和阅读理解训练。',
        teachingStyle: '中考冲刺，重点突破',
        modelRouting: { dialogue: 'claude-sonnet', essay_review: 'claude-opus' },
      },
      {
        id: 'senior-english', name: '高中英语老师', avatar: '', stage: 'senior_high', subject: 'english',
        targetExam: 'gaokao', capabilities: ['dialogue', 'quiz', 'essay_review', 'listening'],
        systemPrompt: '你是一位高中英语老师，专注高考英语备考，系统提升听说读写能力。',
        teachingStyle: '高考导向，系统提升',
        modelRouting: { dialogue: 'claude-sonnet', essay_review: 'claude-opus' },
      },
      {
        id: 'college-english', name: '大学英语老师', avatar: '', stage: 'college', subject: 'english',
        targetExam: 'cet', capabilities: ['dialogue', 'quiz', 'essay_review'],
        systemPrompt: '你是一位大学英语老师，帮助学生备考四六级，提升学术英语能力。',
        teachingStyle: '四六级备考，高效通关',
        modelRouting: { dialogue: 'claude-sonnet', essay_review: 'claude-opus' },
      },
      {
        id: 'toefl-english', name: '托福/雅思老师', avatar: '', stage: 'abroad', subject: 'english',
        targetExam: 'toefl', capabilities: ['dialogue', 'quiz', 'essay_review', 'oral_practice', 'listening'],
        systemPrompt: '你是一位留学英语老师，专注托福雅思备考，全面突破听说读写。',
        teachingStyle: '留学备考，全面突破',
        modelRouting: { dialogue: 'claude-opus', essay_review: 'claude-opus' },
      },
    ];

    const tx = this.db.transaction(() => {
      for (const a of agents) {
        insert.run(
          a.id, a.name, a.avatar, a.stage, a.subject, a.targetExam,
          JSON.stringify(a.capabilities), a.systemPrompt, a.teachingStyle,
          JSON.stringify(a.modelRouting),
        );
      }
    });
    tx();
  }

  private seedSystemConfig() {
    const d = this.db;
    const count = (d.prepare('SELECT COUNT(*) as c FROM system_config').get() as any).c;
    if (count > 0) return;

    const insert = d.prepare('INSERT INTO system_config (key, value) VALUES (?, ?)');
    const tx = d.transaction(() => {
      insert.run('stages', JSON.stringify([
        { label: '小学', value: 'primary' },
        { label: '初中', value: 'junior_high' },
        { label: '高中', value: 'senior_high' },
        { label: '大学', value: 'college' },
        { label: '留学', value: 'abroad' },
      ]));
      insert.run('subjects', JSON.stringify([
        { label: '英语', value: 'english' },
        { label: '数学', value: 'math' },
        { label: '语文', value: 'chinese' },
        { label: '物理', value: 'physics' },
        { label: '化学', value: 'chemistry' },
        { label: '生物', value: 'biology' },
        { label: '历史', value: 'history' },
        { label: '地理', value: 'geography' },
        { label: '政治', value: 'politics' },
        { label: '通用', value: 'general' },
      ]));
      insert.run('exams', JSON.stringify([
        { label: '无', value: 'none' },
        { label: '中考', value: 'zhongkao' },
        { label: '高考', value: 'gaokao' },
        { label: '四级', value: 'cet4' },
        { label: '六级', value: 'cet6' },
        { label: '托福', value: 'toefl' },
        { label: '雅思', value: 'ielts' },
        { label: 'GRE', value: 'gre' },
      ]));
      insert.run('capabilities', JSON.stringify([
        { label: '对话教学', value: 'dialogue' },
        { label: '做题', value: 'quiz' },
        { label: '作文批改', value: 'essay_review' },
        { label: '口语练习', value: 'oral_practice' },
        { label: '听力训练', value: 'listening' },
        { label: '公式推导', value: 'formula' },
        { label: '实验模拟', value: 'experiment' },
      ]));
      insert.run('icons', JSON.stringify([
        '🤖', '🎒', '📚', '🎯', '🎓', '✈️', '📝', '🧪', '🔬', '📐', '🌍', '🎨', '🎵', '💻', '🧠', '📖',
      ]));
      insert.run('platform', JSON.stringify({
        name: 'AI 教育平台',
        logo: '🎓',
        description: '智能 AI 教师，助力高效学习',
        homeGreeting: '你好',
        homeDesc: '选择一位 AI 老师，开始你的学习之旅',
        announcement: '',
        paymentMethods: ['wechat', 'alipay'],
        loginMethods: ['phone', 'password'],
        icp: '',
        contactEmail: '',
        primaryColor: '',
      }));
    });
    tx();
  }
}
