import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

@Injectable()
export class LlmService {
  private client: OpenAI;
  private defaultModel: string;

  constructor(private config: ConfigService) {
    this.client = new OpenAI({
      apiKey: this.config.get('ARK_API_KEY', 'e934ab82-67ea-41f8-9d8d-b1aff85e7f74'),
      baseURL: this.config.get('ARK_BASE_URL', 'https://ark.cn-beijing.volces.com/api/v3'),
    });
    this.defaultModel = this.config.get('ARK_MODEL', 'ep-20250416114912-nsdxw');
  }

  /**
   * 流式调用 LLM，支持按 Agent 配置传入模型和参数
   */
  async *streamChat(messages: ChatMessage[], options?: LlmOptions): AsyncGenerator<string> {
    const model = options?.model && options.model !== 'default' ? options.model : this.defaultModel;
    const stream = await this.client.chat.completions.create({
      model,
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
}
