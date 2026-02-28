import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { DatabaseService } from '../database/database.service';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface LlmProvider {
  id: string;
  name: string;
  baseURL: string;
  apiKey: string;
  models: LlmModel[];
  enabled: boolean;
}

export interface LlmModel {
  id: string;
  name: string;
  modelId: string;
}

@Injectable()
export class LlmService {
  private defaultClient: OpenAI;
  private defaultModel: string;
  private providerClients: Map<string, OpenAI> = new Map();
  private modelToProvider: Map<string, { client: OpenAI; modelId: string }> = new Map();

  constructor(
    private config: ConfigService,
    private db: DatabaseService,
  ) {
    // 默认提供商（环境变量 fallback）
    this.defaultClient = new OpenAI({
      apiKey: this.config.get('ARK_API_KEY', 'e934ab82-67ea-41f8-9d8d-b1aff85e7f74'),
      baseURL: this.config.get('ARK_BASE_URL', 'https://ark.cn-beijing.volces.com/api/v3'),
    });
    this.defaultModel = this.config.get('ARK_MODEL', 'ep-20250416114912-nsdxw');

    // 从数据库加载已配置的提供商
    this.loadProviders();
  }

  /** 从 system_config 加载模型提供商配置 */
  loadProviders() {
    try {
      const row = this.db.getDb().prepare('SELECT value FROM system_config WHERE key = ?').get('llm_providers') as any;
      if (!row) return;
      const providers: LlmProvider[] = JSON.parse(row.value);
      this.providerClients.clear();
      this.modelToProvider.clear();

      for (const provider of providers) {
        if (!provider.enabled) continue;
        const client = new OpenAI({
          apiKey: provider.apiKey,
          baseURL: provider.baseURL,
        });
        this.providerClients.set(provider.id, client);

        for (const model of provider.models) {
          this.modelToProvider.set(model.id, { client, modelId: model.modelId });
        }
      }
    } catch (err) {
      console.error('Failed to load LLM providers:', err);
    }
  }

  /** 根据 model key 解析出 client 和实际 modelId */
  private resolveModel(modelKey?: string): { client: OpenAI; modelId: string } {
    if (!modelKey || modelKey === 'default') {
      return { client: this.defaultClient, modelId: this.defaultModel };
    }

    const mapped = this.modelToProvider.get(modelKey);
    if (mapped) return mapped;

    // 未找到映射，用默认 client + modelKey 作为 modelId（兼容旧配置）
    return { client: this.defaultClient, modelId: modelKey };
  }

  /**
   * 流式调用 LLM，支持按 Agent 配置传入模型和参数
   */
  async *streamChat(messages: ChatMessage[], options?: LlmOptions): AsyncGenerator<string> {
    const { client, modelId } = this.resolveModel(options?.model);
    const stream = await client.chat.completions.create({
      model: modelId,
      messages,
      stream: true,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 2048,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) {
        yield delta;
      }
    }
  }

  /** 获取所有已配置的提供商（供管理接口使用） */
  getProviders(): LlmProvider[] {
    try {
      const row = this.db.getDb().prepare('SELECT value FROM system_config WHERE key = ?').get('llm_providers') as any;
      if (!row) return [];
      return JSON.parse(row.value);
    } catch {
      return [];
    }
  }

  /** 获取所有可用模型列表（供智能体配置下拉使用） */
  getAvailableModels(): { id: string; name: string; provider: string }[] {
    const models: { id: string; name: string; provider: string }[] = [];
    models.push({ id: 'default', name: `默认模型 (${this.defaultModel})`, provider: '默认' });

    const providers = this.getProviders();
    for (const provider of providers) {
      if (!provider.enabled) continue;
      for (const model of provider.models) {
        models.push({ id: model.id, name: model.name, provider: provider.name });
      }
    }
    return models;
  }

  /** 保存提供商配置并重新加载 */
  saveProviders(providers: LlmProvider[]) {
    const d = this.db.getDb();
    const json = JSON.stringify(providers);
    const existing = d.prepare('SELECT key FROM system_config WHERE key = ?').get('llm_providers');
    if (existing) {
      d.prepare("UPDATE system_config SET value = ?, updated_at = datetime('now') WHERE key = ?").run(json, 'llm_providers');
    } else {
      d.prepare('INSERT INTO system_config (key, value) VALUES (?, ?)').run('llm_providers', json);
    }
    this.loadProviders();
    return providers;
  }
}
