import 'dotenv/config';
import crypto from 'crypto';
import path from 'path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  createSessionToken,
  hashPassword,
  requireAuth,
  revokeSessionToken,
  toPublicUser,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.js';
import {
  debugCodeWithGemini,
  explainCodeWithGemini,
  formatGeminiError,
  generateTestsWithGemini,
  optimizeCodeWithGemini,
} from './server/gemini.js';
import {
  createUser,
  deleteUserSession,
  findUserByEmail,
  findUserSession,
  getUserStats,
  listUserSessions,
  saveHistorySession,
} from './server/store.js';
import {
  validateAnalyzeInput,
  validateLoginInput,
  validateSessionId,
  validateSignupInput,
} from './server/validation.js';
import type { AnalysisTool, HistorySession, ProgrammingLanguage } from './src/shared/types.js';
import { LANGUAGE_LABELS, TOOL_LABELS } from './src/shared/types.js';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function buildSessionTitle(
  tool: AnalysisTool,
  language: ProgrammingLanguage,
  code: string,
  customTitle?: string
): string {
  if (customTitle) return customTitle;
  const firstMeaningfulLine = code
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length > 0 && !l.startsWith('//') && !l.startsWith('#') && !l.startsWith('/*'));
  if (firstMeaningfulLine) {
    const snippet = firstMeaningfulLine.length > 44
      ? `${firstMeaningfulLine.slice(0, 44)}...`
      : firstMeaningfulLine;
    return `${snippet}`;
  }
  return `${LANGUAGE_LABELS[language]} ${TOOL_LABELS[tool]} Session`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Basic security headers (compatible with AI Studio preview iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY.trim().length > 0 &&
        process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
    res.json({ ok: true, geminiConfigured });
  });

  // ── Authentication Routes ───────────────────────────────────────────────
  app.post('/api/auth/signup', (req: Request, res: Response) => {
    const validation = validateSignupInput(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const { name, email, password } = validation.data;
    if (findUserByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const user = createUser({
      id: crypto.randomUUID(),
      name,
      email,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    });

    const token = createSessionToken(user.id);
    res.status(201).json({
      token,
      user: toPublicUser(user),
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const validation = validateLoginInput(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const { email, password } = validation.data;
    const user = findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = createSessionToken(user.id);
    res.json({
      token,
      user: toPublicUser(user),
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.token) {
      revokeSessionToken(req.token);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  // ── Dashboard Stats Route ───────────────────────────────────────────────
  app.get('/api/stats', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const stats = getUserStats(req.user!.id);
    res.json(stats);
  });

  // ── History Routes ──────────────────────────────────────────────────────
  app.get('/api/history', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const tool = typeof req.query.tool === 'string' ? req.query.tool : 'all';
    const language = typeof req.query.language === 'string' ? req.query.language : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const sessions = listUserSessions(req.user!.id, { tool, language, q });
    res.json({ sessions });
  });

  app.get('/api/history/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const idCheck = validateSessionId(req.params.id);
    if (!idCheck.ok) {
      res.status(400).json({ error: idCheck.error });
      return;
    }
    const session = findUserSession(req.user!.id, idCheck.data);
    if (!session) {
      res.status(404).json({ error: 'Debugging session not found.' });
      return;
    }
    res.json({ session });
  });

  app.delete('/api/history/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const idCheck = validateSessionId(req.params.id);
    if (!idCheck.ok) {
      res.status(400).json({ error: idCheck.error });
      return;
    }
    const deleted = deleteUserSession(req.user!.id, idCheck.data);
    if (!deleted) {
      res.status(404).json({ error: 'Debugging session not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // ── AI Analysis Routes (Google Gemini API) ──────────────────────────────
  app.post('/api/analyze/debug', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const validation = validateAnalyzeInput(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const { code, language, title } = validation.data;
    try {
      const result = await debugCodeWithGemini(code, language);
      const session: HistorySession = {
        id: crypto.randomUUID(),
        userId: req.user!.id,
        tool: 'debug',
        language,
        title: buildSessionTitle('debug', language, code, title),
        code,
        result,
        errorCount: result.errorCount,
        createdAt: new Date().toISOString(),
      };
      saveHistorySession(session);
      res.json({ result, session });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/analyze/explain', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const validation = validateAnalyzeInput(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const { code, language, title } = validation.data;
    try {
      const result = await explainCodeWithGemini(code, language);
      const session: HistorySession = {
        id: crypto.randomUUID(),
        userId: req.user!.id,
        tool: 'explain',
        language,
        title: buildSessionTitle('explain', language, code, title),
        code,
        result,
        createdAt: new Date().toISOString(),
      };
      saveHistorySession(session);
      res.json({ result, session });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/analyze/optimize', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const validation = validateAnalyzeInput(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const { code, language, title } = validation.data;
    try {
      const result = await optimizeCodeWithGemini(code, language);
      const session: HistorySession = {
        id: crypto.randomUUID(),
        userId: req.user!.id,
        tool: 'optimize',
        language,
        title: buildSessionTitle('optimize', language, code, title),
        code,
        result,
        createdAt: new Date().toISOString(),
      };
      saveHistorySession(session);
      res.json({ result, session });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/analyze/tests', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const validation = validateAnalyzeInput(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const { code, language, title } = validation.data;
    try {
      const result = await generateTestsWithGemini(code, language);
      const session: HistorySession = {
        id: crypto.randomUUID(),
        userId: req.user!.id,
        tool: 'tests',
        language,
        title: buildSessionTitle('tests', language, code, title),
        code,
        result,
        createdAt: new Date().toISOString(),
      };
      saveHistorySession(session);
      res.json({ result, session });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Global error handler for malformed JSON bodies, etc.
  app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    if (err.status === 400 || err instanceof SyntaxError) {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    res.status(500).json({ error: 'Internal server error.' });
  });

  // Mount Vite middleware in dev, or serve static build in production
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Code Doctor server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AI Code Doctor server:', err);
  process.exit(1);
});
