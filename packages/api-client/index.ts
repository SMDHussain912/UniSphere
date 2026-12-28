import type { LabRun, LabResult, LabSessionInfo } from '@unisphere/shared-types';

export interface LoginCredentials {
  email: string;
  password: string;
  captcha: string;
}

export interface LoginResult {
  success: boolean;
  user: {
    _id: string;
    fullname: { firstname: string; lastname?: string };
    email: string;
    role: string;
    active: boolean;
  };
  token: string;
  message: string;
}

export type RequestInit = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: string;
  credentials?: 'include' | 'omit' | 'same-origin';
};

export interface Transport {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  onAuthFailure?: () => void;
}

export class BaseApiClient {
  private token: string | null = null;
  transport: Transport;
  baseUrl: string;

  constructor(transportOrUrl: Transport | string = 'http://localhost:3000', url = 'http://localhost:3000') {
    this.baseUrl = (typeof transportOrUrl === 'string' ? transportOrUrl : url).replace(/\/$/, '');
    this.transport = typeof transportOrUrl === 'string' ? { fetch: (url, init) => fetch(url, init) } : transportOrUrl;
  }

  getToken() { return this.token; }
  setToken(token: string) { this.token = token; }
  clearToken() { this.token = null; }
  getBaseUrl() { return this.baseUrl; }
  buildUrl(endpoint: string) {
    const path = endpoint.replace(/^\/?(api\/)?/, '');
    return `${this.baseUrl}/api/${path}`;
  }

  async request<T>(path: string, body?: unknown): Promise<{ data: T; message: string }> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    const response = await this.transport.fetch(this.buildUrl(path), {
      method: body === undefined ? 'GET' : 'POST', credentials: 'include', headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 401) {
      this.clearToken();
      this.transport.onAuthFailure?.();
    }
    const result = await response.json();
    if (!response.ok || result.status !== 'success') throw new Error(result.message || 'Request failed');
    return result;
  }

  async logout() {
    try {
      const { message } = await this.request('/api/v1/auth/logout', {});
      return { success: true, message };
    } finally { this.clearToken(); }
  }
}

export class AuthApi {
  constructor(protected client: BaseApiClient) {}

  async login(params: LoginCredentials): Promise<LoginResult> {
    try {
      const { data, message } = await this.client.request<{
        user: LoginResult['user'] & { id: string }; token?: string;
      }>('/api/v1/auth/login', params);
      if (data.token) this.client.setToken(data.token);
      return { success: true, user: { ...data.user, _id: data.user.id, active: true }, token: data.token || '', message };
    } catch (err) {
      return {
        success: false, token: '', message: err instanceof Error ? err.message : 'Login failed',
        user: { _id: '', fullname: { firstname: '' }, email: '', role: 'user', active: false },
      };
    }
  }

  async refresh() {
    try {
      const { message } = await this.client.request('/api/v1/auth/me');
      return { success: true, token: this.client.getToken(), message };
    } catch (err) {
      return { success: false, token: null, message: err instanceof Error ? err.message : 'Session expired' };
    }
  }
}

export type LabSessionCreateParams = { sessionType?: 'practice' };
export type LabSessionInfoResult = LabSessionInfo;

export class LabApi {
  constructor(protected client: BaseApiClient) {}

  async run(params: LabRun) {
    return (await this.client.request<LabResult>('/api/v1/code/run', params)).data;
  }

  async create(params: LabSessionCreateParams = {}) {
    return (await this.client.request<{ session: LabSessionInfo }>('/api/v1/lab', params)).data.session;
  }

  async getActive() {
    return (await this.client.request<LabSessionInfo | null>('/api/v1/lab/active')).data;
  }

  async getMySessions() {
    return (await this.client.request<LabSessionInfo[]>('/api/v1/lab')).data;
  }

  async stop(sessionId: string) {
    const { message } = await this.client.request('/api/v1/lab/' + encodeURIComponent(sessionId) + '/stop', {});
    return { success: true, message };
  }
}
