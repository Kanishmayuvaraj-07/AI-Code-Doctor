import type { ProgrammingLanguage } from '../src/shared/types.js';

const VALID_LANGUAGES = new Set<ProgrammingLanguage>([
  'python',
  'java',
  'javascript',
  'cpp',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const MAX_CODE_LENGTH = 30000;
export const MAX_NAME_LENGTH = 80;
export const MAX_EMAIL_LENGTH = 160;
export const MIN_PASSWORD_LENGTH = 6;
export const MAX_PASSWORD_LENGTH = 128;

export interface ValidationOutcome<T> {
  ok: true;
  data: T;
}

export interface ValidationFailure {
  ok: false;
  error: string;
}

export type ValidationResult<T> = ValidationOutcome<T> | ValidationFailure;

export function validateSignupInput(
  body: unknown
): ValidationResult<{ name: string; email: string; password: string }> {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  const { name, email, password } = body as Record<string, unknown>;

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Name must be between 2 and ${MAX_NAME_LENGTH} characters.` };
  }
  if (
    typeof email !== 'string' ||
    email.trim().length > MAX_EMAIL_LENGTH ||
    !EMAIL_REGEX.test(email.trim().toLowerCase())
  ) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (
    typeof password !== 'string' ||
    password.length < MIN_PASSWORD_LENGTH ||
    password.length > MAX_PASSWORD_LENGTH
  ) {
    return {
      ok: false,
      error: `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.`,
    };
  }

  return {
    ok: true,
    data: {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    },
  };
}

export function validateLoginInput(
  body: unknown
): ValidationResult<{ email: string; password: string }> {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  const { email, password } = body as Record<string, unknown>;

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim().toLowerCase())) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (typeof password !== 'string' || password.length === 0 || password.length > MAX_PASSWORD_LENGTH) {
    return { ok: false, error: 'Please enter your password.' };
  }

  return {
    ok: true,
    data: {
      email: email.trim().toLowerCase(),
      password,
    },
  };
}

export function validateAnalyzeInput(
  body: unknown
): ValidationResult<{ code: string; language: ProgrammingLanguage; title?: string }> {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  const { code, language, title } = body as Record<string, unknown>;

  if (typeof language !== 'string' || !VALID_LANGUAGES.has(language as ProgrammingLanguage)) {
    return { ok: false, error: 'Language must be one of: python, java, javascript, or cpp.' };
  }
  if (typeof code !== 'string' || code.trim().length < 3) {
    return { ok: false, error: 'Please paste at least a few characters of code to analyze.' };
  }
  if (code.length > MAX_CODE_LENGTH) {
    return {
      ok: false,
      error: `Code input exceeds the ${MAX_CODE_LENGTH.toLocaleString()} character limit.`,
    };
  }

  const cleanTitle =
    typeof title === 'string' && title.trim().length > 0
      ? title.trim().slice(0, 100)
      : undefined;

  return {
    ok: true,
    data: {
      code,
      language: language as ProgrammingLanguage,
      title: cleanTitle,
    },
  };
}

export function validateSessionId(id: unknown): ValidationResult<string> {
  if (typeof id !== 'string' || id.trim().length < 8 || id.trim().length > 80) {
    return { ok: false, error: 'Invalid session identifier.' };
  }
  if (!/^[a-zA-Z0-9-]+$/.test(id.trim())) {
    return { ok: false, error: 'Invalid session identifier format.' };
  }
  return { ok: true, data: id.trim() };
}
