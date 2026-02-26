import type {
  AgentConfig,
  User,
  Conversation,
  ApiResponse,
  PaginatedResponse,
  Stage,
  Subject,
} from '@edu/types';

/** API 客户端 */
export class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  setToken(token: string) {
    this.token = token;
  }

  clearToken() {
    this.token = null;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers,
    });

    if (!res.ok) {
      throw new Error(`API Error: ${res.status} ${res.statusText}`);
    }

    const json: ApiResponse<T> = await res.json();
    if (json.code !== 0) {
      throw new Error(json.message);
    }
    return json.data;
  }

  // ---- 认证 ----
  async loginByPhone(phone: string, code: string) {
    return this.request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, code }),
    });
  }

  async getProfile() {
    return this.request<User>('/api/user/profile');
  }

  // ---- AI 老师 ----
  async getAgents(stage?: Stage, subject?: Subject) {
    const params = new URLSearchParams();
    if (stage) params.set('stage', stage);
    if (subject) params.set('subject', subject);
    return this.request<AgentConfig[]>(`/api/agents?${params}`);
  }

  async getAgent(id: string) {
    return this.request<AgentConfig>(`/api/agents/${id}`);
  }

  // ---- 对话 ----
  async getConversations(page = 1, pageSize = 20) {
    return this.request<PaginatedResponse<Conversation>>(
      `/api/conversations?page=${page}&pageSize=${pageSize}`,
    );
  }

  async createConversation(agentId: string) {
    return this.request<Conversation>('/api/conversations', {
      method: 'POST',
      body: JSON.stringify({ agentId }),
    });
  }
}

export const apiClient = new ApiClient('');

export function initApiClient(baseUrl: string): ApiClient {
  const client = new ApiClient(baseUrl);
  return client;
}
