import type {
  AuthUser,
  DashboardStats,
  DebugResult,
  ExplainResult,
  HistorySession,
  OptimizeResult,
  ProgrammingLanguage,
  TestCasesResult,
} from '../shared/types';

// Keep auth token strictly in JS memory (never persisted in localStorage/sessionStorage)
let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError('Unable to reach the server. Please check your connection.', 0);
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `Request failed with status ${response.status}.`;
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export const api = {
  auth: {
    signup(name: string, email: string, password: string): Promise<{ token: string; user: AuthUser }> {
      return request('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
    },
    login(email: string, password: string): Promise<{ token: string; user: AuthUser }> {
      return request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
    },
    logout(): Promise<{ ok: boolean }> {
      return request('/api/auth/logout', { method: 'POST' });
    },
    me(): Promise<{ user: AuthUser }> {
      return request('/api/auth/me');
    },
  },
  stats: {
    get(): Promise<DashboardStats> {
      return request('/api/stats');
    },
  },
  history: {
    list(params?: { tool?: string; language?: string; q?: string }): Promise<{ sessions: HistorySession[] }> {
      const search = new URLSearchParams();
      if (params?.tool && params.tool !== 'all') search.set('tool', params.tool);
      if (params?.language && params.language !== 'all') search.set('language', params.language);
      if (params?.q?.trim()) search.set('q', params.q.trim());
      const qs = search.toString();
      return request(`/api/history${qs ? `?${qs}` : ''}`);
    },
    get(id: string): Promise<{ session: HistorySession }> {
      return request(`/api/history/${encodeURIComponent(id)}`);
    },
    delete(id: string): Promise<{ ok: boolean }> {
      return request(`/api/history/${encodeURIComponent(id)}`, { method: 'DELETE' });
    },
  },
  analyze: {
    debug(
      code: string,
      language: ProgrammingLanguage,
      title?: string
    ): Promise<{ result: DebugResult; session: HistorySession }> {
      return request('/api/analyze/debug', {
        method: 'POST',
        body: JSON.stringify({ code, language, title }),
      });
    },
    explain(
      code: string,
      language: ProgrammingLanguage,
      title?: string
    ): Promise<{ result: ExplainResult; session: HistorySession }> {
      return request('/api/analyze/explain', {
        method: 'POST',
        body: JSON.stringify({ code, language, title }),
      });
    },
    optimize(
      code: string,
      language: ProgrammingLanguage,
      title?: string
    ): Promise<{ result: OptimizeResult; session: HistorySession }> {
      return request('/api/analyze/optimize', {
        method: 'POST',
        body: JSON.stringify({ code, language, title }),
      });
    },
    tests(
      code: string,
      language: ProgrammingLanguage,
      title?: string
    ): Promise<{ result: TestCasesResult; session: HistorySession }> {
      return request('/api/analyze/tests', {
        method: 'POST',
        body: JSON.stringify({ code, language, title }),
      });
    },
  },
};
