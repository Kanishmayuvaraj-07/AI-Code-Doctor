import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  History,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react';
import type { AnalysisTool, HistorySession, ProgrammingLanguage } from '../shared/types';
import { LANGUAGE_LABELS, TOOL_LABELS } from '../shared/types';
import { api, ApiError } from '../services/api';
import { useToast } from './ToastProvider';

interface HistoryViewProps {
  onOpenSession: (session: HistorySession) => void;
  onSessionDeleted: () => void;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function HistoryView({ onOpenSession, onSessionDeleted }: HistoryViewProps) {
  const { notify } = useToast();
  const [sessions, setSessions] = useState<HistorySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toolFilter, setToolFilter] = useState<string>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.history.list({
        tool: toolFilter,
        language: languageFilter,
        q: searchQuery,
      });
      setSessions(response.sessions);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load debugging history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadHistory();
    }, 180);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolFilter, languageFilter, searchQuery]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await api.history.delete(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      setConfirmDeleteId(null);
      onSessionDeleted();
      notify('Debugging session deleted.', 'success');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Could not delete session.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="animate-panel-in space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-white">Saved sessions</h2>
        <p className="mt-1 text-sm text-slate-400">
          Review previous debugging reports, explanations, optimizations, and test suites stored in your workspace.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#1E293B] bg-[#111827] p-1 w-fit">
          {(['all', 'debug', 'explain', 'optimize', 'tests'] as Array<'all' | AnalysisTool>).map(
            (tool) => (
              <button
                key={tool}
                type="button"
                onClick={() => setToolFilter(tool)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  toolFilter === tool
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-400 hover:bg-[#1E293B] hover:text-slate-200'
                }`}
              >
                {tool === 'all' ? 'All Tools' : TOOL_LABELS[tool]}
              </button>
            )
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sessions..."
              aria-label="Search debugging history"
              className="w-full rounded-lg border border-[#1E293B] bg-[#111827] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none sm:w-56"
            />
          </div>

          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            aria-label="Filter by programming language"
            className="rounded-lg border border-[#1E293B] bg-[#111827] px-3 py-2 text-xs text-slate-200 focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="all">All Languages</option>
            {(['python', 'javascript', 'java', 'cpp'] as ProgrammingLanguage[]).map((lang) => (
              <option key={lang} value={lang}>
                {LANGUAGE_LABELS[lang]}
              </option>
            ))}
          </select>
        </div>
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

      {/* Sessions Table */}
      <div className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#111827]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-lg bg-[#161F32]" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <History className="h-8 w-8 text-slate-500" />
            <p className="mt-3 text-sm font-medium text-slate-200">No matching sessions</p>
            <p className="mt-1 max-w-sm text-xs text-slate-400">
              {searchQuery || toolFilter !== 'all' || languageFilter !== 'all'
                ? 'Try clearing your search or filters to view all saved analyses.'
                : 'Every debug scan, code explanation, optimization, and test suite you run will be saved here automatically.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#1E293B] text-xs font-medium text-slate-500">
                  <th className="px-5 py-3 font-medium">Session</th>
                  <th className="px-4 py-3 font-medium">Tool</th>
                  <th className="px-4 py-3 font-medium">Language</th>
                  <th className="px-4 py-3 font-medium">Findings</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {sessions.map((session) => (
                  <tr key={session.id} className="transition-colors hover:bg-[#161F32]">
                    <td className="max-w-[280px] truncate px-5 py-3.5 font-mono text-xs text-slate-100">
                      {session.title}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-300">
                      {TOOL_LABELS[session.tool]}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-400">
                      {LANGUAGE_LABELS[session.language]}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs tabular-nums text-slate-400">
                      {session.tool === 'debug'
                        ? `${session.errorCount ?? 0} ${(session.errorCount ?? 0) === 1 ? 'issue' : 'issues'}`
                        : 'Saved'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs tabular-nums text-slate-500">
                      {formatDate(session.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenSession(session)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#334155] px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-[#3B82F6] hover:text-white"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Open
                        </button>
                        {confirmDeleteId === session.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDelete(session.id)}
                              disabled={deletingId === session.id}
                              className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                            >
                              {deletingId === session.id && (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              )}
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md px-2 py-1 text-xs text-slate-400 hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(session.id)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
                            aria-label={`Delete ${session.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
