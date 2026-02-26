import type { Message, MessageRole, MessageContentType } from '@edu/types';

/** SSE 流式聊天客户端 */
export class ChatClient {
  private baseUrl: string;
  private abortController: AbortController | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  /** 发送消息并接收流式响应 */
  async sendMessage(
    conversationId: string,
    content: string,
    agentId: string,
    token: string,
    onChunk: (chunk: string) => void,
    onDone: (fullMessage: Message) => void,
    onError: (error: Error) => void,
  ): Promise<void> {
    this.abortController = new AbortController();

    try {
      const response = await fetch(`${this.baseUrl}/api/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ conversationId, content, agentId }),
        signal: this.abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`Chat request failed: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        const lines = text.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              const message: Message = {
                id: '',
                conversationId,
                role: 'assistant',
                contentType: 'text',
                content: fullContent,
                createdAt: new Date().toISOString(),
              };
              onDone(message);
              return;
            }
            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                fullContent += parsed.content;
                onChunk(parsed.content);
              }
            } catch {
              // skip malformed JSON
            }
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      onError(err instanceof Error ? err : new Error(String(err)));
    }
  }

  /** 中断当前流式响应 */
  abort(): void {
    this.abortController?.abort();
    this.abortController = null;
  }
}

/** 创建用户消息对象 */
export function createUserMessage(
  conversationId: string,
  content: string,
  contentType: MessageContentType = 'text',
): Message {
  return {
    id: `msg_${Date.now()}`,
    conversationId,
    role: 'user' as MessageRole,
    contentType,
    content,
    createdAt: new Date().toISOString(),
  };
}

export { ChatClient as default };
