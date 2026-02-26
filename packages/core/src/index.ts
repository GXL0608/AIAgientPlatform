import type {
  AgentConfig,
  User,
  Conversation,
  Message,
  ApiResponse,
  Stage,
  Subject,
  AuthResponse,
  UserSettings,
} from '@edu/types';

export { createAuthStore } from './stores/auth.store';
export type { AuthState } from './stores/auth.store';
export { createSettingsStore } from './stores/settings.store';
export type { SettingsState } from './stores/settings.store';
export { createAgentsStore } from './stores/agents.store';
export type { AgentsState } from './stores/agents.store';

/** API 客户端 */
export class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  setToken(token: string) { this.token = token; }
  clearToken() { this.token = null; }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const res = await fetch(`${this.baseUrl}${path}`, { ...options, headers });
    if (!res.ok) throw new Error(`API Error: ${res.status} ${res.statusText}`);
    const json: ApiResponse<T> = await res.json();
    if (json.code !== 0) throw new Error(json.message);
    return json.data;
  }

  // ---- 认证 ----
  async sendCode(phone: string) {
    return this.request<null>('/api/auth/send-code', {
      method: 'POST', body: JSON.stringify({ phone }),
    });
  }

  async loginByPhone(phone: string, code: string) {
    return this.request<AuthResponse>('/api/auth/login', {
      method: 'POST', body: JSON.stringify({ phone, code }),
    });
  }

  async loginByPassword(username: string, password: string) {
    return this.request<AuthResponse>('/api/auth/login-password', {
      method: 'POST', body: JSON.stringify({ username, password }),
    });
  }

  async register(phone: string, code: string, nickname?: string) {
    return this.request<AuthResponse>('/api/auth/register', {
      method: 'POST', body: JSON.stringify({ phone, code, nickname }),
    });
  }

  async registerByPassword(username: string, password: string, nickname?: string) {
    return this.request<AuthResponse>('/api/auth/register-password', {
      method: 'POST', body: JSON.stringify({ username, password, nickname }),
    });
  }

  async getProfile() {
    return this.request<User>('/api/auth/profile');
  }

  async updateProfile(updates: Partial<User>) {
    return this.request<User>('/api/auth/profile', {
      method: 'PUT', body: JSON.stringify(updates),
    });
  }

  // ---- 设置 ----
  async getSettings() {
    return this.request<UserSettings>('/api/settings');
  }

  async updateSettings(updates: Partial<UserSettings>) {
    return this.request<UserSettings>('/api/settings', {
      method: 'PUT', body: JSON.stringify(updates),
    });
  }

  // ---- AI 老师 ----
  async getAgents(stage?: Stage, subject?: Subject) {
    const params = new URLSearchParams();
    if (stage) params.set('stage', stage);
    if (subject) params.set('subject', subject);
    return this.request<AgentConfig[]>(`/api/agents?${params}`);
  }

  async getAgentsAdmin() {
    return this.request<AgentConfig[]>('/api/agents/admin');
  }

  async getAgent(id: string) {
    return this.request<AgentConfig>(`/api/agents/${id}`);
  }

  async subscribeAgent(agentId: string) {
    return this.request<null>(`/api/agents/${agentId}/subscribe`, { method: 'POST' });
  }

  async unsubscribeAgent(agentId: string) {
    return this.request<null>(`/api/agents/${agentId}/subscribe`, { method: 'DELETE' });
  }

  async getSubscribedAgents() {
    return this.request<AgentConfig[]>('/api/agents/subscribed');
  }

  // ---- 对话 ----
  async getConversations() {
    return this.request<Conversation[]>('/api/chat/conversations');
  }

  async createConversation(agentId: string, title?: string) {
    return this.request<Conversation>('/api/chat/conversations', {
      method: 'POST', body: JSON.stringify({ agentId, title }),
    });
  }

  async getMessages(conversationId: string) {
    return this.request<Message[]>(`/api/chat/conversations/${conversationId}/messages`);
  }

  streamChat(body: { conversationId: string; content: string; agentId: string }) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    return fetch(`${this.baseUrl}/api/chat/stream`, {
      method: 'POST', headers, body: JSON.stringify(body),
    });
  }
}

export const apiClient = new ApiClient('');

export function initApiClient(baseUrl: string): ApiClient {
  const client = new ApiClient(baseUrl);
  return client;
}
