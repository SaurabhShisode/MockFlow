export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export const METHODS: Method[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export interface Mock {
  _id: string;
  path: string;
  method: Method;
  status: number;
  response: unknown;
  delay: number;
  createdAt: string;
  lastAccessed: string;
  accessCount: number;
  isDynamic?: boolean;
  collectionId?: string | null;
  failRate?: number;
  failStatus?: number;
}

/** What the create form edits. `response` is the raw text in the editor. */
export interface MockDraft {
  path: string;
  method: Method;
  status: number;
  response: string;
  delay: number;
  isDynamic: boolean;
  failRate?: number;
  failStatus?: number;
}

export interface Collection {
  _id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
}

export interface RequestLog {
  _id: string;
  timestamp: string;
  method: string;
  path: string;
  statusCode: number;
  responseTime?: number;
  clientIP?: string;
  headers?: Record<string, string>;
  requestBody?: unknown;
  responseBody?: unknown;
}

export type Page = 'home' | 'create' | 'mocks' | 'logs' | 'analytics' | 'settings';
