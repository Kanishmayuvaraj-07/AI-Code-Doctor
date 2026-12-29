export type ProgrammingLanguage = 'python' | 'java' | 'javascript' | 'cpp';

export type AnalysisTool = 'debug' | 'explain' | 'optimize' | 'tests';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface DetectedError {
  line: number;
  type: 'Syntax Error' | 'Logical Error' | 'Runtime Error' | 'Best Practice';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  explanation: string;
  fixSummary: string;
}

export interface DebugResult {
  summary: string;
  hasErrors: boolean;
  errorCount: number;
  errors: DetectedError[];
  correctedCode: string;
  verificationNote: string;
}

export interface LineExplanation {
  lineRange: string;
  code: string;
  explanation: string;
}

export interface SymbolExplanation {
  name: string;
  kind: 'function' | 'class' | 'variable' | 'parameter' | 'import' | 'constant';
  purpose: string;
}

export interface ExplainResult {
  overview: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  symbols: SymbolExplanation[];
  lineByLine: LineExplanation[];
  keyTakeaways: string[];
}

export interface OptimizationSuggestion {
  title: string;
  category: 'Time Complexity' | 'Space Complexity' | 'Readability' | 'Reliability' | 'Memory';
  impact: 'High' | 'Medium' | 'Low';
  explanation: string;
}

export interface OptimizeResult {
  summary: string;
  beforeTimeComplexity: string;
  afterTimeComplexity: string;
  beforeSpaceComplexity: string;
  afterSpaceComplexity: string;
  suggestions: OptimizationSuggestion[];
  optimizedCode: string;
  improvementsSummary: string[];
}

export interface GeneratedTestCase {
  name: string;
  category: 'Normal' | 'Edge Case' | 'Boundary' | 'Error Handling';
  input: string;
  expectedOutput: string;
  explanation: string;
}

export interface TestCasesResult {
  summary: string;
  targetDescription: string;
  testCases: GeneratedTestCase[];
  testSuiteCode: string;
}

export type AnalysisResult =
  | DebugResult
  | ExplainResult
  | OptimizeResult
  | TestCasesResult;

export interface HistorySession {
  id: string;
  userId: string;
  tool: AnalysisTool;
  language: ProgrammingLanguage;
  title: string;
  code: string;
  result: AnalysisResult;
  errorCount?: number;
  createdAt: string;
}

export interface DashboardStats {
  totalAnalyses: number;
  errorsDetected: number;
  byTool: Record<AnalysisTool, number>;
  byLanguage: Record<ProgrammingLanguage, number>;
  recentSessions: HistorySession[];
}

export const LANGUAGE_LABELS: Record<ProgrammingLanguage, string> = {
  python: 'Python',
  java: 'Java',
  javascript: 'JavaScript',
  cpp: 'C++',
};

export const TOOL_LABELS: Record<AnalysisTool, string> = {
  debug: 'Debugger',
  explain: 'Explainer',
  optimize: 'Optimizer',
  tests: 'Test Cases',
};
