import { GoogleGenAI } from '@google/genai';
import type {
  DebugResult,
  ExplainResult,
  OptimizeResult,
  ProgrammingLanguage,
  TestCasesResult,
} from '../src/shared/types.js';
import { LANGUAGE_LABELS } from '../src/shared/types.js';

const MODEL_NAME = 'gemini-helium';

let cachedClient: GoogleGenAI | null = null;
let cachedKey = '';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets or your .env file.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

function parseJsonResponse<T>(raw: string | undefined, context: string): T {
  const text = raw?.trim();
  if (!text) {
    throw new Error(`Received an empty response from Gemini during ${context}.`);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Could not parse structured JSON returned by Gemini during ${context}.`);
  }
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  if (err && typeof err === 'object') {
    const e = err as { statusCode?: number; status?: number; message?: string };
    const status = e.statusCode ?? e.status ?? 500;
    const msg = e.message ?? 'An unexpected AI service error occurred.';

    if (status === 503 || msg.includes('GEMINI_API_KEY is not configured')) {
      return { status: 503, message: msg };
    }
    if (status === 400 && /API_KEY_INVALID|invalid api key/i.test(msg)) {
      return {
        status: 400,
        message: 'The configured Gemini API key appears invalid. Please verify it in Settings > Secrets.',
      };
    }
    if (status === 403 || /PERMISSION_DENIED/i.test(msg)) {
      return {
        status: 403,
        message: 'Gemini API access was denied. Please check your API key permissions in Settings > Secrets.',
      };
    }
    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) {
      return {
        status: 429,
        message: 'Gemini API quota limit reached. Please wait a moment and try again, or check your billing quota.',
      };
    }
    return { status: status >= 400 && status < 600 ? status : 500, message: msg };
  }
  return { status: 500, message: 'An unexpected error occurred while contacting Gemini.' };
}

async function runWithRetry<T>(operation: () => Promise<T>, maxRetries = 1): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (err) {
      attempt += 1;
      const formatted = formatGeminiError(err);
      const retryable = formatted.status === 429 || formatted.status >= 502;
      if (!retryable || attempt > maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
}

export async function debugCodeWithGemini(
  code: string,
  language: ProgrammingLanguage
): Promise<DebugResult> {
  const ai = getGeminiClient();
  const langName = LANGUAGE_LABELS[language];

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction: `You are AI Code Doctor, an expert senior engineer and patient computer science tutor.
Analyze the provided ${langName} code for syntax errors, logical bugs, runtime issues (e.g. off-by-one errors, null/undefined dereferences, division by zero, infinite loops, uninitialized variables, integer overflow), and clear bad practices.
Explain every issue in clear, simple English that students and developers can immediately understand.
Provide complete, clean, runnable corrected code preserving the original intent. If no errors exist, set hasErrors to false, errors to [], explain briefly why the code is sound, and return the clean original code in correctedCode.
Always respond strictly matching the requested JSON schema.`,
      input: `Language: ${langName}\n\nCode to debug:\n\`\`\`${language}\n${code}\n\`\`\``,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string', description: 'Short 1-2 sentence overview of what was found.' },
            hasErrors: { type: 'boolean' },
            errorCount: { type: 'integer' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  line: { type: 'integer', description: '1-based line number where the issue occurs.' },
                  type: {
                    type: 'string',
                    enum: ['Syntax Error', 'Logical Error', 'Runtime Error', 'Best Practice'],
                  },
                  severity: {
                    type: 'string',
                    enum: ['critical', 'warning', 'info'],
                  },
                  title: { type: 'string' },
                  explanation: { type: 'string', description: 'Simple English explanation.' },
                  fixSummary: { type: 'string', description: 'How to fix this issue.' },
                },
                required: ['line', 'type', 'severity', 'title', 'explanation', 'fixSummary'],
              },
            },
            correctedCode: { type: 'string', description: 'Full corrected source code without markdown fences.' },
            verificationNote: { type: 'string', description: 'Brief note on how the fixed code behaves.' },
          },
          required: ['summary', 'hasErrors', 'errorCount', 'errors', 'correctedCode', 'verificationNote'],
        },
      },
    })
  );

  const parsed = parseJsonResponse<DebugResult>(interaction.output_text, 'debugging');
  return {
    summary: parsed.summary,
    hasErrors: Boolean(parsed.hasErrors && parsed.errors.length > 0),
    errorCount: Array.isArray(parsed.errors) ? parsed.errors.length : 0,
    errors: Array.isArray(parsed.errors) ? parsed.errors : [],
    correctedCode: parsed.correctedCode ?? code,
    verificationNote: parsed.verificationNote ?? '',
  };
}

export async function explainCodeWithGemini(
  code: string,
  language: ProgrammingLanguage
): Promise<ExplainResult> {
  const ai = getGeminiClient();
  const langName = LANGUAGE_LABELS[language];

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction: `You are AI Code Doctor, a friendly computer science instructor.
Explain the provided ${langName} code so a beginner can thoroughly understand how it works.
Include:
1. A concise overview of what the program does.
2. Key symbols (functions, classes, variables, parameters, imports, constants) and their purposes.
3. A line-by-line (or logical statement-by-statement) breakdown explaining every important line clearly.
4. 2 to 4 concise key takeaways summarizing concepts demonstrated in the snippet.
Always respond strictly matching the requested JSON schema.`,
      input: `Language: ${langName}\n\nCode to explain:\n\`\`\`${language}\n${code}\n\`\`\``,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            overview: { type: 'string' },
            difficulty: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced'] },
            symbols: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  kind: {
                    type: 'string',
                    enum: ['function', 'class', 'variable', 'parameter', 'import', 'constant'],
                  },
                  purpose: { type: 'string' },
                },
                required: ['name', 'kind', 'purpose'],
              },
            },
            lineByLine: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  lineRange: { type: 'string', description: 'e.g. Line 1 or Lines 3-5' },
                  code: { type: 'string', description: 'Exact snippet from those lines.' },
                  explanation: { type: 'string' },
                },
                required: ['lineRange', 'code', 'explanation'],
              },
            },
            keyTakeaways: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['overview', 'difficulty', 'symbols', 'lineByLine', 'keyTakeaways'],
        },
      },
    })
  );

  return parseJsonResponse<ExplainResult>(interaction.output_text, 'explanation');
}

export async function optimizeCodeWithGemini(
  code: string,
  language: ProgrammingLanguage
): Promise<OptimizeResult> {
  const ai = getGeminiClient();
  const langName = LANGUAGE_LABELS[language];

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction: `You are AI Code Doctor, a principal performance engineer.
Analyze the provided ${langName} code for algorithmic time complexity, space complexity, redundant computations, unnecessary allocations, readability, and idiomatic style.
Provide realistic Big-O complexity before and after optimization, actionable suggestions, clean complete optimized code (without markdown fences) that preserves exact behavior, and a short summary of why the new code is better.
Always respond strictly matching the requested JSON schema.`,
      input: `Language: ${langName}\n\nCode to optimize:\n\`\`\`${language}\n${code}\n\`\`\``,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            beforeTimeComplexity: { type: 'string', description: 'e.g. O(n^2)' },
            afterTimeComplexity: { type: 'string', description: 'e.g. O(n)' },
            beforeSpaceComplexity: { type: 'string', description: 'e.g. O(1)' },
            afterSpaceComplexity: { type: 'string', description: 'e.g. O(n)' },
            suggestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  category: {
                    type: 'string',
                    enum: ['Time Complexity', 'Space Complexity', 'Readability', 'Reliability', 'Memory'],
                  },
                  impact: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                  explanation: { type: 'string' },
                },
                required: ['title', 'category', 'impact', 'explanation'],
              },
            },
            optimizedCode: { type: 'string', description: 'Complete optimized code without markdown fences.' },
            improvementsSummary: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: [
            'summary',
            'beforeTimeComplexity',
            'afterTimeComplexity',
            'beforeSpaceComplexity',
            'afterSpaceComplexity',
            'suggestions',
            'optimizedCode',
            'improvementsSummary',
          ],
        },
      },
    })
  );

  return parseJsonResponse<OptimizeResult>(interaction.output_text, 'optimization');
}

export async function generateTestsWithGemini(
  code: string,
  language: ProgrammingLanguage
): Promise<TestCasesResult> {
  const ai = getGeminiClient();
  const langName = LANGUAGE_LABELS[language];

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction: `You are AI Code Doctor, a software quality engineer.
Analyze the provided ${langName} code and generate a thorough, accurate suite of test cases covering:
- Normal cases (typical inputs)
- Edge cases (empty input, single element, duplicates, zero, negative numbers)
- Boundary cases (large inputs or limits)
- Error handling cases (invalid types, division by zero, missing keys, where relevant)
Include exact expected outputs and a concise runnable test script written in idiomatic ${langName} (without markdown fences).
Always respond strictly matching the requested JSON schema.`,
      input: `Language: ${langName}\n\nCode to generate tests for:\n\`\`\`${language}\n${code}\n\`\`\``,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            targetDescription: { type: 'string', description: 'What function/logic is being tested.' },
            testCases: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  category: {
                    type: 'string',
                    enum: ['Normal', 'Edge Case', 'Boundary', 'Error Handling'],
                  },
                  input: { type: 'string' },
                  expectedOutput: { type: 'string' },
                  explanation: { type: 'string' },
                },
                required: ['name', 'category', 'input', 'expectedOutput', 'explanation'],
              },
            },
            testSuiteCode: {
              type: 'string',
              description: 'Runnable unit test code in the same programming language without markdown fences.',
            },
          },
          required: ['summary', 'targetDescription', 'testCases', 'testSuiteCode'],
        },
      },
    })
  );

  return parseJsonResponse<TestCasesResult>(interaction.output_text, 'test generation');
}
