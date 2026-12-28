export interface User {
    _id: string;
    fullname: {
        firstname: string;
        lastname?: string;
    };
    email: string;
    phone?: string;
    dob?: string;
    gender?: string;
    qualification?: string;
    role: 'student' | 'staff' | 'admin' | 'user';
    active: boolean;
    createdAt: string;
    updatedAt: string;
}
export interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data?: T;
    error?: string | {
        code: string;
        message: string;
        path?: string[];
    };
    metadata?: {
        requestId: string;
        timestamp: string;
        path: string;
    };
}
export interface LoginCredentials {
    email: string;
    password: string;
}
export interface LoginResponse {
    token: string;
    user: User;
}
export interface LoginResult {
    success: boolean;
    user: User;
    token: string;
    message: string;
}
export interface RefreshTokenResponse {
    token: string;
}
export interface SessionData {
    sessionId: string;
    userId: string;
    expiresAt: string;
}
export type LabLanguage = 'javascript' | 'python' | 'sql' | 'c' | 'cpp' | 'ruby';
export interface LabRun {
    language: LabLanguage;
    code: string;
    input?: string;
}
export interface LabResult {
    language: LabLanguage;
    output: string;
    error: string;
    exitCode: number;
}
export interface LabSessionInfo {
    _id: string;
    userId: string;
    sessionType: 'practice';
    url: string;
    status: 'active' | 'stopped' | 'expired';
    expiresAt: string;
}
export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';
export interface EndpointDefinition {
    path: string;
    method: Method;
    auth: 'public' | 'private' | 'admin';
    requireBody?: boolean;
}
export declare class AppError extends Error {
    statusCode: number;
    code: string;
    constructor(message: string, statusCode: number, code?: string);
}
export declare const AUTH_ENDPOINTS: {
    readonly LOGIN: '/api/v1/auth/login';
    readonly REGISTER: '/api/v1/auth/register';
    readonly LOGOUT: '/api/v1/auth/logout';
    readonly ME: '/api/v1/auth/me';
    readonly REFRESH: '/api/v1/auth/refresh';
};
export declare const LAB_ENDPOINTS: {
    readonly RUN: '/api/v1/code/run';
    readonly CREATE_SESSION: '/api/v1/lab';
    readonly STOP_SESSION: '/api/v1/lab/:sessionId/stop';
    readonly ACTIVE_SESSION: '/api/v1/lab/active';
    readonly LIST_SESSIONS: '/api/v1/lab';
};
export type AuthEndpoint = typeof AUTH_ENDPOINTS[keyof typeof AUTH_ENDPOINTS];
export type LabEndpoint = typeof LAB_ENDPOINTS[keyof typeof LAB_ENDPOINTS];
