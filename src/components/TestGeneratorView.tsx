import { useEffect, useState } from 'react';
import { AlertCircle, FlaskConical, Loader2 } from 'lucide-react';
import type { HistorySession, ProgrammingLanguage, TestCasesResult } from '../shared/types';
import { EXPLAIN_SAMPLES } from '../data/samples';
import { api, ApiError } from '../services/api';
import { CodeEditor } from './CodeEditor';
import { CodeViewer } from './CodeViewer';
import { useToast } from './ToastProvider';

interface TestGeneratorViewProps {
  initialSession?: HistorySession | null;
  onAnalysisSaved: () => void;
}

export function TestGeneratorView({ initialSession, onAnalysisSaved }: TestGeneratorViewProps) {
  const { notify } = useToast();
  const [language, setLanguage] = useState<ProgrammingLanguage>('python');
  const [code, setCode] = useState<string>(EXPLAIN_SAMPLES.python.code);
  const [title, setTitle] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TestCasesResult | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  useEffect(() => {
    if (initialSession && initialSession.tool === 'tests') {
      setLanguage(initialSession.language);
      setCode(initialSession.code);
      setTitle(initialSession.title);
      setResult(initialSession.result as TestCasesResult);
      setError('');
    }
  }, [initialSession]);

  const handleLoadSample = () => {
    const sample = EXPLAIN_SAMPLES[language];
    setCode(sample.code);
    setTitle(sample.title);
    setResult(null);
    setError('');
  };

  const handleGenerate = async () => {
    if (code.trim().length < 3) {
      setError('Please paste code into the editor before generating test cases.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await api.analyze.tests(code, language, title.trim() || undefined);
      setResult(response.result);
      setCategoryFilter('All');
      onAnalysisSaved();
      notify(`Generated ${response.result.testCases.length} test cases and saved session.`, 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to generate test cases.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const filteredCases =
    result?.testCases.filter((tc) => categoryFilter === 'All' || tc.category === categoryFilter) ?? [];

  return (
    <div className="animate-panel-in space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Generate test cases and edge cases automatically
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Verify your functions with normal, boundary, edge, and error-handling inputs alongside runnable test code.
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6D28D9] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating Tests...
            </>
          ) : (
            <>
              <FlaskConical className="h-4 w-4" />
              Generate Test Cases
            </>
          )}
        </button>
      </div>

      <div className="max-w-md">
        <label htmlFor="tests-title" className="mb-1.5 block text-xs font-medium text-slate-400">
          Session label (optional)
        </label>
        <input
          id="tests-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Factorial edge cases"
          maxLength={100}
          className="w-full rounded-lg border border-[#1E293B] bg-[#111827] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#8B5CF6] focus:outline-none"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="flex flex-col gap-3 xl:col-span-5">
          <div className="text-xs font-medium text-slate-300">Code Under Test</div>
          <CodeEditor
            value={code}
            onChange={setCode}
            language={language}
            onLanguageChange={(next) => {
              setLanguage(next);
              setResult(null);
            }}
            onLoadSample={handleLoadSample}
            minHeightClass="min-h-[380px]"
          />
        </div>

        <div className="flex flex-col gap-4 xl:col-span-7">
          <div className="text-xs font-medium text-slate-300">Generated Test Suite</div>

          {loading ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-[#1E293B] bg-[#111827] p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#38BDF8]" />
              <p className="mt-4 text-sm font-medium text-white">
                Designing normal and edge-case scenarios
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Calculating expected outputs and drafting a runnable test script.
              </p>
            </div>
          ) : !result ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-[#334155] bg-[#111827]/50 p-8 text-center">
              <FlaskConical className="h-8 w-8 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-200">Ready to generate tests</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                Click Generate Test Cases to get structured test inputs, expected outputs, edge cases, and runnable code.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-5">
                <div className="text-sm font-semibold text-white">{result.targetDescription}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{result.summary}</p>
              </div>

              {/* Category Filter */}
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#1E293B] bg-[#111827] p-1 w-fit">
                {['All', 'Normal', 'Edge Case', 'Boundary', 'Error Handling'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      categoryFilter === cat
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-400 hover:bg-[#1E293B] hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Test Cases Table */}
              <div className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#111827]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#1E293B] text-slate-500">
                        <th className="px-4 py-3 font-medium">Case</th>
                        <th className="px-4 py-3 font-medium">Input</th>
                        <th className="px-4 py-3 font-medium">Expected Output</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E293B]">
                      {filteredCases.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                            No test cases in this category.
                          </td>
                        </tr>
                      ) : (
                        filteredCases.map((tc, idx) => (
                          <tr key={idx} className="align-top transition-colors hover:bg-[#161F32]">
                            <td className="px-4 py-3">
                              <div className="font-medium text-white">{tc.name}</div>
                              <div className="mt-0.5 text-[11px] text-slate-400">{tc.category}</div>
                              <p className="mt-1.5 max-w-[240px] leading-relaxed text-slate-400">
                                {tc.explanation}
                              </p>
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-200">{tc.input}</td>
                            <td className="px-4 py-3 font-mono text-emerald-300">
                              {tc.expectedOutput}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Runnable Test Suite Code */}
              <CodeViewer
                code={result.testSuiteCode}
                language={language}
                title="Runnable Test Script"
                maxHeightClass="max-h-[340px]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
