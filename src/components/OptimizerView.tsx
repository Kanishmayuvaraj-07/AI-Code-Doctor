import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Zap } from 'lucide-react';
import type { HistorySession, OptimizeResult, ProgrammingLanguage } from '../shared/types';
import { OPTIMIZE_SAMPLES } from '../data/samples';
import { api, ApiError } from '../services/api';
import { CodeEditor } from './CodeEditor';
import { CodeViewer } from './CodeViewer';
import { useToast } from './ToastProvider';

interface OptimizerViewProps {
  initialSession?: HistorySession | null;
  onAnalysisSaved: () => void;
}

export function OptimizerView({ initialSession, onAnalysisSaved }: OptimizerViewProps) {
  const { notify } = useToast();
  const [language, setLanguage] = useState<ProgrammingLanguage>('python');
  const [code, setCode] = useState<string>(OPTIMIZE_SAMPLES.python.code);
  const [title, setTitle] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<OptimizeResult | null>(null);

  useEffect(() => {
    if (initialSession && initialSession.tool === 'optimize') {
      setLanguage(initialSession.language);
      setCode(initialSession.code);
      setTitle(initialSession.title);
      setResult(initialSession.result as OptimizeResult);
      setError('');
    }
  }, [initialSession]);

  const handleLoadSample = () => {
    const sample = OPTIMIZE_SAMPLES[language];
    setCode(sample.code);
    setTitle(sample.title);
    setResult(null);
    setError('');
  };

  const handleOptimize = async () => {
    if (code.trim().length < 3) {
      setError('Please paste code into the editor before running optimization.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await api.analyze.optimize(code, language, title.trim() || undefined);
      setResult(response.result);
      onAnalysisSaved();
      notify('Optimization report generated and saved to history.', 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to optimize code.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-panel-in space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Analyze performance and optimize code
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Inspect time and space complexity, uncover bottlenecks, and generate cleaner, faster implementations.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOptimize}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Optimizing Code...
            </>
          ) : (
            <>
              <Zap className="h-4 w-4" />
              Optimize Code
            </>
          )}
        </button>
      </div>

      <div className="max-w-md">
        <label htmlFor="optimize-title" className="mb-1.5 block text-xs font-medium text-slate-400">
          Session label (optional)
        </label>
        <input
          id="optimize-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Two Sum complexity improvement"
          maxLength={100}
          className="w-full rounded-lg border border-[#1E293B] bg-[#111827] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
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

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="flex flex-col gap-3">
          <div className="text-xs font-medium text-slate-300">Original Code</div>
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

        <div className="flex flex-col gap-4">
          <div className="text-xs font-medium text-slate-300">Performance Report</div>

          {loading ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-[#1E293B] bg-[#111827] p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#818CF8]" />
              <p className="mt-4 text-sm font-medium text-white">
                Measuring algorithmic complexity
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Drafting optimized code and performance trade-offs with Gemini AI.
              </p>
            </div>
          ) : !result ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-[#334155] bg-[#111827]/50 p-8 text-center">
              <Zap className="h-8 w-8 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-200">Ready to optimize</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                Click Optimize Code to compare Big-O complexity and review concrete performance improvements.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Complexity Comparison */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-4">
                  <div className="text-xs text-slate-400">Time Complexity</div>
                  <div className="mt-2 flex items-center gap-2 font-mono text-sm">
                    <span className="text-slate-400">{result.beforeTimeComplexity}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#60A5FA]" />
                    <span className="font-semibold text-emerald-400">
                      {result.afterTimeComplexity}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-4">
                  <div className="text-xs text-slate-400">Space Complexity</div>
                  <div className="mt-2 flex items-center gap-2 font-mono text-sm">
                    <span className="text-slate-400">{result.beforeSpaceComplexity}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#A78BFA]" />
                    <span className="font-semibold text-white">
                      {result.afterSpaceComplexity}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-5">
                <div className="text-xs font-medium text-slate-300">Summary</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{result.summary}</p>
              </div>

              {/* Suggestions */}
              {result.suggestions.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#111827]">
                  <div className="border-b border-[#1E293B] px-5 py-3 text-xs font-medium text-slate-300">
                    Suggested Improvements ({result.suggestions.length})
                  </div>
                  <div className="divide-y divide-[#1E293B]">
                    {result.suggestions.map((s, idx) => (
                      <div key={idx} className="p-4">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="font-medium text-slate-200">{s.category}</span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span
                            className={
                              s.impact === 'High'
                                ? 'text-emerald-400'
                                : s.impact === 'Medium'
                                  ? 'text-amber-300'
                                  : 'text-slate-400'
                            }
                          >
                            {s.impact} impact
                          </span>
                        </div>
                        <h4 className="mt-1.5 text-sm font-semibold text-white">{s.title}</h4>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">{s.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Optimized Code */}
              <CodeViewer
                code={result.optimizedCode}
                language={language}
                title="Optimized Code"
              />

              {/* Why it's better */}
              {result.improvementsSummary.length > 0 && (
                <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-5">
                  <div className="text-xs font-medium text-slate-300">What Improved</div>
                  <ul className="mt-3 space-y-2">
                    {result.improvementsSummary.map((line, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-300">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
