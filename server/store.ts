import fs from 'fs';
import path from 'path';
import type {
  AnalysisTool,
  DashboardStats,
  HistorySession,
  ProgrammingLanguage,
} from '../src/shared/types.js';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

interface StoreShape {
  users: StoredUser[];
  sessions: HistorySession[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const EMPTY_STORE: StoreShape = {
  users: [],
  sessions: [],
};

let memoryCache: StoreShape | null = null;

function ensureStoreLoaded(): StoreShape {
  if (memoryCache) return memoryCache;

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      memoryCache = { users: [], sessions: [] };
      persistStore(memoryCache);
      return memoryCache;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreShape>;
    memoryCache = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
    return memoryCache;
  } catch {
    memoryCache = { users: [], sessions: [] };
    return memoryCache;
  }
}

function persistStore(data: StoreShape): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function findUserByEmail(email: string): StoredUser | undefined {
  const store = ensureStoreLoaded();
  return store.users.find((u) => u.email === email.toLowerCase());
}

export function findUserById(id: string): StoredUser | undefined {
  const store = ensureStoreLoaded();
  return store.users.find((u) => u.id === id);
}

export function createUser(user: StoredUser): StoredUser {
  const store = ensureStoreLoaded();
  store.users.push(user);
  persistStore(store);
  return user;
}

export function saveHistorySession(session: HistorySession): HistorySession {
  const store = ensureStoreLoaded();
  store.sessions.unshift(session);
  // Keep latest 500 sessions per user to bound file growth
  const userCount = store.sessions.filter((s) => s.userId === session.userId).length;
  if (userCount > 500) {
    let keptForUser = 0;
    store.sessions = store.sessions.filter((s) => {
      if (s.userId !== session.userId) return true;
      keptForUser += 1;
      return keptForUser <= 500;
    });
  }
  persistStore(store);
  return session;
}

export function listUserSessions(
  userId: string,
  filters?: { tool?: string; language?: string; q?: string }
): HistorySession[] {
  const store = ensureStoreLoaded();
  const query = filters?.q?.trim().toLowerCase() ?? '';

  return store.sessions.filter((s) => {
    if (s.userId !== userId) return false;
    if (filters?.tool && filters.tool !== 'all' && s.tool !== filters.tool) return false;
    if (filters?.language && filters.language !== 'all' && s.language !== filters.language) return false;
    if (query) {
      const hay = `${s.title} ${s.code} ${s.language} ${s.tool}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export function findUserSession(userId: string, sessionId: string): HistorySession | undefined {
  const store = ensureStoreLoaded();
  return store.sessions.find((s) => s.id === sessionId && s.userId === userId);
}

export function deleteUserSession(userId: string, sessionId: string): boolean {
  const store = ensureStoreLoaded();
  const index = store.sessions.findIndex((s) => s.id === sessionId && s.userId === userId);
  if (index === -1) return false;
  store.sessions.splice(index, 1);
  persistStore(store);
  return true;
}

export function getUserStats(userId: string): DashboardStats {
  const sessions = listUserSessions(userId);
  const byTool: Record<AnalysisTool, number> = {
    debug: 0,
    explain: 0,
    optimize: 0,
    tests: 0,
  };
  const byLanguage: Record<ProgrammingLanguage, number> = {
    python: 0,
    java: 0,
    javascript: 0,
    cpp: 0,
  };
  let errorsDetected = 0;

  for (const s of sessions) {
    byTool[s.tool] = (byTool[s.tool] ?? 0) + 1;
    byLanguage[s.language] = (byLanguage[s.language] ?? 0) + 1;
    if (typeof s.errorCount === 'number' && s.errorCount > 0) {
      errorsDetected += s.errorCount;
    }
  }

  return {
    totalAnalyses: sessions.length,
    errorsDetected,
    byTool,
    byLanguage,
    recentSessions: sessions.slice(0, 6),
  };
}

export function resetStoreForEmptyCheck(): StoreShape {
  return EMPTY_STORE;
}
