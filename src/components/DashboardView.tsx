import {
  ArrowUpRight,
  BookOpen,
  Bug,
  FlaskConical,
  History,
  Zap,
} from 'lucide-react';
import type {
  AnalysisTool,
  AuthUser,
  DashboardStats,
  HistorySession,
  ProgrammingLanguage,
} from '../shared/types';
import { LANGUAGE_LABELS, TOOL_LABELS } from '../shared/types';
import type { NavPage } from './Sidebar';

interface DashboardViewProps {
  user: AuthUser;
  stats: DashboardStats | null;
  loading: boolean;
  onNavigate: (page: NavPage) => void;
  onOpenSession: (session: HistorySession) => void;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DashboardView({
  user,
  stats,
  loading,
  onNavigate,
  onOpenSession,
}: DashboardViewProps) {
  const firstName = user.name.trim().split(/\s+/)[0] || 'Developer';

  const total = stats?.totalAnalyses ?? 0;
  const errorsDetected = stats?.errorsDetected ?? 0;
  const debugRuns = stats?.byTool.debug ?? 0;
  const optimizedRuns = stats?.byTool.optimize ?? 0;

  const toolEntries: Array<{ id: AnalysisTool; label: string; count: number; color: string }> = [
    { id: 'debug', label: 'Debugger', count: stats?.byTool.debug ?? 0, color: 'bg-[#3B82F6]' },
    { id: 'explain', label: 'Explainer', count: stats?.byTool.explain ?? 0, color: 'bg-[#8B5CF6]' },
    { id: 'optimize', label: 'Optimizer', count: stats?.byTool.optimize ?? 0, color: 'bg-[#6366F1]' },
    { id: 'tests', label: 'Test Cases', count: stats?.byTool.tests ?? 0, color: 'bg-[#38BDF8]' },
  ];

  const langEntries: Array<{ id: ProgrammingLanguage; label: string; count: number }> = [
    { id: 'python', label: 'Python', count: stats?.byLanguage.python ?? 0 },
    { id: 'javascript', label: 'JavaScript', count: stats?.byLanguage.javascript ?? 0 },
    { id: 'java', label: 'Java', count: stats?.byLanguage.java ?? 0 },
    { id: 'cpp', label: 'C++', count: stats?.byLanguage.cpp ?? 0 },
  ];

  const maxToolCount = Math.max(1, ...toolEntries.map((t) => t.count));

  return (
    <div className="animate-panel-in space-y-8">
      {/* Compact Welcome Banner */}
      <section className="relative overflow-hidden rounded-xl border border-[#1E293B] bg-[#111827] px-6 py-7 sm:px-8 sm:py-8">
        <img
          src="/src/assets/images/dashboard_slate_accent_1798563949865.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1120] via-[#0B1120]/85 to-transparent"
        />
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
              Welcome back, {firstName}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Analyze bugs, understand complex logic line by line, optimize performance, and generate edge-case test suites powered by Google Gemini.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('debug')}
              className="whitespace-nowrap shrink-0 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
            >
              Open Debugger
            </button>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="whitespace-nowrap shrink-0 rounded-lg border border-[#334155] bg-[#0B1120]/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-[#60A5FA] hover:text-white"
            >
              View History
            </button>
          </div>
        </div>
      </section>

      {/* Primary KPI Row */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Analyses', value: total, note: 'All saved sessions' },
          { label: 'Bugs Detected', value: errorsDetected, note: 'Across debugger runs' },
          { label: 'Debug Sessions', value: debugRuns, note: 'Error scans completed' },
          { label: 'Optimizations', value: optimizedRuns, note: 'Performance reviews' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#1E293B] bg-[#111827] px-5 py-4"
          >
            <div className="text-xs font-medium text-slate-400">{kpi.label}</div>
            {loading ? (
              <div className="mt-3 h-8 w-16 animate-pulse rounded bg-[#1E293B]" />
            ) : (
              <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-white">
                {kpi.value}
              </div>
            )}
            <div className="mt-1 text-xs text-slate-500">{kpi.note}</div>
          </div>
        ))}
      </section>

      {/* Quick Tools Navigation */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-white">Tools</h3>
          <span className="text-xs text-slate-500">Choose an assistant workflow</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              page: 'debug' as NavPage,
              title: 'AI Code Debugger',
              desc: 'Detect syntax and logical bugs with simple explanations and corrected code.',
              icon: Bug,
              iconColor: 'text-[#60A5FA]',
            },
            {
              page: 'explain' as NavPage,
              title: 'AI Code Explainer',
              desc: 'Walk through functions, variables, and every line in beginner-friendly English.',
              icon: BookOpen,
              iconColor: 'text-[#A78BFA]',
            },
            {
              page: 'optimize' as NavPage,
              title: 'AI Code Optimizer',
              desc: 'Inspect Big-O complexity, spot bottlenecks, and generate faster code.',
              icon: Zap,
              iconColor: 'text-[#818CF8]',
            },
            {
              page: 'tests' as NavPage,
              title: 'Test Case Generator',
              desc: 'Generate normal, boundary, and edge cases with expected outputs.',
              icon: FlaskConical,
              iconColor: 'text-[#38BDF8]',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.page}
                type="button"
                onClick={() => onNavigate(card.page)}
                className="group flex flex-col items-start rounded-xl border border-[#1E293B] bg-[#111827] p-5 text-left transition-colors hover:border-[#3B82F6]/60 hover:bg-[#141D2F]"
              >
                <div className="flex w-full items-center justify-between">
                  <Icon className={`h-5 w-5 ${card.iconColor}`} />
                  <ArrowUpRight className="h-4 w-4 text-slate-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-200" />
                </div>
                <div className="mt-4 font-display text-base font-semibold text-white">
                  {card.title}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{card.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Statistics Breakdown + Recent Sessions */}
      <section className="grid gap-6 xl:grid-cols-12">
        {/* Usage Breakdown */}
        <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-6 xl:col-span-5">
          <h3 className="font-display text-base font-semibold text-white">Usage Statistics</h3>
          <p className="mt-1 text-xs text-slate-400">Distribution across tools and languages</p>

          <div className="mt-6 space-y-4">
            {toolEntries.map((item) => {
              const pct = total > 0 ? Math.round((item.count / maxToolCount) * 100) : 0;
              return (
                <div key={item.id}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300">{item.label}</span>
                    <span className="font-mono tabular-nums text-slate-400">{item.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#1E293B]">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 border-t border-[#1E293B] pt-5">
            <div className="mb-3 text-xs font-medium text-slate-400">Languages Analyzed</div>
            <div className="grid grid-cols-2 gap-y-2.5 text-xs">
              {langEntries.map((lang) => (
                <div key={lang.id} className="flex items-center justify-between pr-4">
                  <span className="text-slate-300">{lang.label}</span>
                  <span className="font-mono tabular-nums text-slate-500">{lang.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Debugging Activities */}
        <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-6 xl:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">Recent Activity</h3>
              <p className="mt-1 text-xs text-slate-400">Latest saved debugging and analysis sessions</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="whitespace-nowrap shrink-0 text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD]"
            >
              View All
            </button>
          </div>

          {loading ? (
            <div className="mt-5 space-y-3">
              {[1, 2, 3].map((row) => (
                <div key={row} className="h-12 animate-pulse rounded-lg bg-[#161F32]" />
              ))}
            </div>
          ) : !stats || stats.recentSessions.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center rounded-lg border border-dashed border-[#334155] px-6 py-10 text-center">
              <History className="h-7 w-7 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-200">No analyses yet</p>
              <p className="mt-1 max-w-xs text-xs text-slate-400">
                Run your first debug scan, explanation, optimization, or test suite to see your activity here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('debug')}
                className="mt-4 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Start First Analysis
              </button>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#1E293B] text-xs font-medium text-slate-500">
                    <th className="pb-2.5 pr-4 font-medium">Snippet</th>
                    <th className="pb-2.5 pr-4 font-medium">Tool</th>
                    <th className="pb-2.5 pr-4 font-medium">Language</th>
                    <th className="pb-2.5 text-right font-medium">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B]">
                  {stats.recentSessions.map((session) => (
                    <tr
                      key={session.id}
                      onClick={() => onOpenSession(session)}
                      className="cursor-pointer transition-colors hover:bg-[#161F32]"
                    >
                      <td className="max-w-[220px] truncate py-3 pr-4 font-mono text-xs text-slate-200">
                        {session.title}
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4 text-xs text-slate-400">
                        {TOOL_LABELS[session.tool]}
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4 text-xs text-slate-400">
                        {LANGUAGE_LABELS[session.language]}
                      </td>
                      <td className="whitespace-nowrap py-3 text-right font-mono text-xs tabular-nums text-slate-500">
                        {formatDate(session.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
