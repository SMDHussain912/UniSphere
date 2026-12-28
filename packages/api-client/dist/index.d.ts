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
        fullname: {
            firstname: string;
            lastname?: string;
        };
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
export declare class BaseApiClient {
    private token;
    transport: Transport;
    baseUrl: string;
    constructor(transportOrUrl?: Transport | string, url?: string);
    getToken(): string | null;
    setToken(token: string): void;
    clearToken(): void;
    getBaseUrl(): string;
    buildUrl(endpoint: string): string;
    request<T>(path: string, body?: unknown): Promise<{
        data: T;
        message: string;
    }>;
    logout(): Promise<{
        success: boolean;
        message: string;
    }>;
}
export declare class AuthApi {
    protected client: BaseApiClient;
    constructor(client: BaseApiClient);
    login(params: LoginCredentials): Promise<LoginResult>;
    refresh(): Promise<{
        success: boolean;
        token: string | null;
        message: string;
    }>;
}
export type LabSessionCreateParams = {
    sessionType?: 'practice';
};
export type LabSessionInfoResult = LabSessionInfo;
export declare class LabApi {
    protected client: BaseApiClient;
    constructor(client: BaseApiClient);
    run(params: LabRun): Promise<LabResult>;
    create(params?: LabSessionCreateParams): Promise<LabSessionInfo>;
    getActive(): Promise<LabSessionInfo | null>;
    getMySessions(): Promise<LabSessionInfo[]>;
    stop(sessionId: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
