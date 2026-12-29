import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bug,
  CheckCircle2,
  Info,
  Loader2,
} from 'lucide-react';
import type { DebugResult, HistorySession, ProgrammingLanguage } from '../shared/types';
import { DEBUG_SAMPLES } from '../data/samples';
import { api, ApiError } from '../services/api';
import { CodeEditor } from './CodeEditor';
import { CodeViewer } from './CodeViewer';
import { useToast } from './ToastProvider';

interface DebuggerViewProps {
  initialSession?: HistorySession | null;
  onAnalysisSaved: () => void;
}

export function DebuggerView({ initialSession, onAnalysisSaved }: DebuggerViewProps) {
  const { notify } = useToast();
  const [language, setLanguage] = useState<ProgrammingLanguage>('python');
  const [code, setCode] = useState<string>(DEBUG_SAMPLES.python.code);
  const [title, setTitle] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<DebugResult | null>(null);

  useEffect(() => {
    if (initialSession && initialSession.tool === 'debug') {
      setLanguage(initialSession.language);
      setCode(initialSession.code);
      setTitle(initialSession.title);
      setResult(initialSession.result as DebugResult);
      setError('');
    }
  }, [initialSession]);

  const highlightedLines = result?.errors.map((e) => e.line).filter((n) => n > 0) ?? [];

  const handleLoadSample = () => {
    const sample = DEBUG_SAMPLES[language];
    setCode(sample.code);
    setTitle(sample.title);
    setResult(null);
    setError('');
  };

  const handleDebug = async () => {
    if (code.trim().length < 3) {
      setError('Please paste code into the editor before running the debugger.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await api.analyze.debug(code, language, title.trim() || undefined);
      setResult(response.result);
      onAnalysisSaved();
      notify(
        response.result.hasErrors
          ? `Found ${response.result.errorCount} ${response.result.errorCount === 1 ? 'issue' : 'issues'} and saved session.`
          : 'No errors detected. Session saved to history.',
        'success'
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to complete debugging analysis.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFix = () => {
    if (!result?.correctedCode) return;
    setCode(result.correctedCode);
    setResult((prev) =>
      prev
        ? { ...prev, hasErrors: false, errorCount: 0, errors: [] }
        : null
    );
    notify('Applied corrected code to the editor.', 'info');
  };

  return (
    <div className="animate-panel-in space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Detect and fix syntax or logical errors
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Paste Python, Java, JavaScript, or C++ code to receive plain-English error explanations and corrected source code.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDebug}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing Code...
            </>
          ) : (
            <>
              <Bug className="h-4 w-4" />
              Debug Code
            </>
          )}
        </button>
      </div>

      {/* Optional Session Title */}
      <div className="max-w-md">
        <label htmlFor="debug-title" className="mb-1.5 block text-xs font-medium text-slate-400">
          Session label (optional)
        </label>
        <input
          id="debug-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Lab 4 average calculator"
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
        {/* Input Editor */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium text-slate-300">Source Code</span>
            {highlightedLines.length > 0 && (
              <span className="text-red-300">
                Highlighted lines: {highlightedLines.join(', ')}
              </span>
            )}
          </div>
          <CodeEditor
            value={code}
            onChange={setCode}
            language={language}
            onLanguageChange={(next) => {
              setLanguage(next);
              setResult(null);
            }}
            highlightedLines={highlightedLines}
            onLoadSample={handleLoadSample}
            minHeightClass="min-h-[380px]"
          />
        </div>

        {/* Output Panel */}
        <div className="flex flex-col gap-4">
          <div className="text-xs font-medium text-slate-300">Diagnostic Output</div>

          {loading ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-[#1E293B] bg-[#111827] p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#60A5FA]" />
              <p className="mt-4 text-sm font-medium text-white">
                Inspecting syntax, control flow, and edge cases
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Preparing line-by-line diagnostics and corrected code with Gemini AI.
              </p>
            </div>
          ) : !result ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-[#334155] bg-[#111827]/50 p-8 text-center">
              <Bug className="h-8 w-8 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-200">Ready to debug</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                Select a language, paste your program or load a sample, then click Debug Code to inspect issues.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary */}
              <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-5">
                <div className="flex items-start gap-3">
                  {result.hasErrors ? (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  )}
                  <div>
                    <div className="font-display text-base font-semibold text-white">
                      {result.hasErrors
                        ? `${result.errorCount} ${result.errorCount === 1 ? 'Issue' : 'Issues'} Detected`
                        : 'No Errors Found'}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">
                      {result.summary}
                    </p>
                    {result.verificationNote && (
                      <p className="mt-2 text-xs text-slate-400">{result.verificationNote}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Error List */}
              {result.errors.length > 0 && (
                <div className="divide-y divide-[#1E293B] overflow-hidden rounded-xl border border-[#1E293B] bg-[#111827]">
                  {result.errors.map((item, idx) => (
                    <div key={`${item.line}-${idx}`} className="p-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {item.severity === 'critical' ? (
                          <AlertCircle className="h-3.5 w-3.5 text-red-400" />
                        ) : item.severity === 'warning' ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                        ) : (
                          <Info className="h-3.5 w-3.5 text-blue-400" />
                        )}
                        <span className="font-mono font-medium tabular-nums text-slate-200">
                          Line {item.line}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span
                          className={
                            item.severity === 'critical'
                              ? 'text-red-300'
                              : item.severity === 'warning'
                                ? 'text-amber-300'
                                : 'text-blue-300'
                          }
                        >
                          {item.type}
                        </span>
                      </div>
                      <h4 className="mt-2 text-sm font-semibold text-white">{item.title}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {item.explanation}
                      </p>
                      <p className="mt-2 text-xs text-[#93C5FD]">
                        Fix: {item.fixSummary}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Corrected Code */}
              <CodeViewer
                code={result.correctedCode}
                language={language}
                title="Corrected Code"
              />
              {result.hasErrors && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleApplyFix}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#334155] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-[#3B82F6] hover:text-white"
                  >
                    Replace Editor Code
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
