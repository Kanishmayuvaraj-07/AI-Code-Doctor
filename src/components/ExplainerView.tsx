import { useEffect, useState } from 'react';
import { AlertCircle, BookOpen, CheckCircle2, Loader2 } from 'lucide-react';
import type { ExplainResult, HistorySession, ProgrammingLanguage } from '../shared/types';
import { EXPLAIN_SAMPLES } from '../data/samples';
import { api, ApiError } from '../services/api';
import { CodeEditor } from './CodeEditor';
import { useToast } from './ToastProvider';

interface ExplainerViewProps {
  initialSession?: HistorySession | null;
  onAnalysisSaved: () => void;
}

export function ExplainerView({ initialSession, onAnalysisSaved }: ExplainerViewProps) {
  const { notify } = useToast();
  const [language, setLanguage] = useState<ProgrammingLanguage>('python');
  const [code, setCode] = useState<string>(EXPLAIN_SAMPLES.python.code);
  const [title, setTitle] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ExplainResult | null>(null);

  useEffect(() => {
    if (initialSession && initialSession.tool === 'explain') {
      setLanguage(initialSession.language);
      setCode(initialSession.code);
      setTitle(initialSession.title);
      setResult(initialSession.result as ExplainResult);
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

  const handleExplain = async () => {
    if (code.trim().length < 3) {
      setError('Please paste code into the editor before explaining it.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await api.analyze.explain(code, language, title.trim() || undefined);
      setResult(response.result);
      onAnalysisSaved();
      notify('Code explanation generated and saved to history.', 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to generate explanation.';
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
            Understand code line by line
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Break down functions, variables, and control flow into clear beginner-friendly explanations.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExplain}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6D28D9] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Explaining Code...
            </>
          ) : (
            <>
              <BookOpen className="h-4 w-4" />
              Explain Code
            </>
          )}
        </button>
      </div>

      <div className="max-w-md">
        <label htmlFor="explain-title" className="mb-1.5 block text-xs font-medium text-slate-400">
          Session label (optional)
        </label>
        <input
          id="explain-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Recursion memoization walkthrough"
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

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="flex flex-col gap-3">
          <div className="text-xs font-medium text-slate-300">Source Code</div>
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
          <div className="text-xs font-medium text-slate-300">Explanation Guide</div>

          {loading ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-[#1E293B] bg-[#111827] p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#A78BFA]" />
              <p className="mt-4 text-sm font-medium text-white">
                Breaking down symbols and execution flow
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Writing a beginner-friendly guide with Gemini AI.
              </p>
            </div>
          ) : !result ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-[#334155] bg-[#111827]/50 p-8 text-center">
              <BookOpen className="h-8 w-8 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-200">Ready to explain</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                Paste any snippet and click Explain Code to see its overview, variables, functions, and line-by-line breakdown.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Overview */}
              <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="font-medium text-slate-300">Overview</span>
                  <span>Level: {result.difficulty}</span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-200">{result.overview}</p>
              </div>

              {/* Functions & Variables */}
              {result.symbols.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#111827]">
                  <div className="border-b border-[#1E293B] px-5 py-3 text-xs font-medium text-slate-300">
                    Functions & Variables ({result.symbols.length})
                  </div>
                  <div className="divide-y divide-[#1E293B]">
                    {result.symbols.map((sym, idx) => (
                      <div key={`${sym.name}-${idx}`} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-start sm:gap-4">
                        <div className="shrink-0 sm:w-40">
                          <code className="font-mono text-xs font-medium text-[#C4B5FD]">
                            {sym.name}
                          </code>
                          <div className="text-[11px] capitalize text-slate-500">{sym.kind}</div>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-300">{sym.purpose}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Line by Line */}
              <div className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#111827]">
                <div className="border-b border-[#1E293B] px-5 py-3 text-xs font-medium text-slate-300">
                  Line-by-Line Walkthrough
                </div>
                <div className="divide-y divide-[#1E293B]">
                  {result.lineByLine.map((step, idx) => (
                    <div key={idx} className="p-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-medium tabular-nums text-[#93C5FD]">
                          {step.lineRange}
                        </span>
                      </div>
                      <pre className="mt-2 overflow-x-auto rounded-md bg-[#0B1120] px-3 py-2 font-mono text-xs text-slate-200">
                        {step.code}
                      </pre>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {step.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Key Takeaways */}
              {result.keyTakeaways.length > 0 && (
                <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-5">
                  <div className="text-xs font-medium text-slate-300">Key Takeaways</div>
                  <ul className="mt-3 space-y-2">
                    {result.keyTakeaways.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-300">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A78BFA]" />
                        <span>{point}</span>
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
