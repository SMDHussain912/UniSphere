export class BaseApiClient {
    constructor(transportOrUrl = 'http://localhost:3000', url = 'http://localhost:3000') {
        this.token = null;
        this.baseUrl = (typeof transportOrUrl === 'string' ? transportOrUrl : url).replace(/\/$/, '');
        this.transport = typeof transportOrUrl === 'string' ? { fetch: (url, init) => fetch(url, init) } : transportOrUrl;
    }
    getToken() { return this.token; }
    setToken(token) { this.token = token; }
    clearToken() { this.token = null; }
    getBaseUrl() { return this.baseUrl; }
    buildUrl(endpoint) {
        const path = endpoint.replace(/^\/?(api\/)?/, '');
        return `${this.baseUrl}/api/${path}`;
    }
    async request(path, body) {
        const headers = { 'Content-Type': 'application/json' };
        if (this.token)
            headers.Authorization = `Bearer ${this.token}`;
        const response = await this.transport.fetch(this.buildUrl(path), {
            method: body === undefined ? 'GET' : 'POST', credentials: 'include', headers,
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        if (response.status === 401) {
            this.clearToken();
            this.transport.onAuthFailure?.();
        }
        const result = await response.json();
        if (!response.ok || result.status !== 'success')
            throw new Error(result.message || 'Request failed');
        return result;
    }
    async logout() {
        try {
            const { message } = await this.request('/api/v1/auth/logout', {});
            return { success: true, message };
        }
        finally {
            this.clearToken();
        }
    }
}
export class AuthApi {
    constructor(client) {
        this.client = client;
    }
    async login(params) {
        try {
            const { data, message } = await this.client.request('/api/v1/auth/login', params);
            if (data.token)
                this.client.setToken(data.token);
            return { success: true, user: { ...data.user, _id: data.user.id, active: true }, token: data.token || '', message };
        }
        catch (err) {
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
        }
        catch (err) {
            return { success: false, token: null, message: err instanceof Error ? err.message : 'Session expired' };
        }
    }
}
export class LabApi {
    constructor(client) {
        this.client = client;
    }
    async run(params) {
        return (await this.client.request('/api/v1/code/run', params)).data;
    }
    async create(params = {}) {
        return (await this.client.request('/api/v1/lab', params)).data.session;
    }
    async getActive() {
        return (await this.client.request('/api/v1/lab/active')).data;
    }
    async getMySessions() {
        return (await this.client.request('/api/v1/lab')).data;
    }
    async stop(sessionId) {
        const { message } = await this.client.request('/api/v1/lab/' + encodeURIComponent(sessionId) + '/stop', {});
        return { success: true, message };
    }
}
