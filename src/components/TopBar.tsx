import { Menu } from 'lucide-react';
import type { NavPage } from './Sidebar';

interface TopBarProps {
  activePage: NavPage;
  onOpenMobile: () => void;
  onQuickDebug: () => void;
}

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  debug: 'AI Code Debugger',
  explain: 'AI Code Explainer',
  optimize: 'AI Code Optimizer',
  tests: 'Test Case Generator',
  history: 'Debugging History',
};

export function TopBar({ activePage, onOpenMobile, onQuickDebug }: TopBarProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#1E293B] bg-[#0B1120] px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="rounded-lg p-2 text-slate-400 hover:bg-[#1E293B] hover:text-white lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-slate-500 sm:inline">Workspace</span>
          <span className="hidden text-slate-600 sm:inline" aria-hidden="true">/</span>
          <h1 className="truncate font-display font-semibold text-white">
            {PAGE_TITLES[activePage]}
          </h1>
        </div>
      </div>

      {activePage !== 'debug' && (
        <button
          type="button"
          onClick={onQuickDebug}
          className="whitespace-nowrap shrink-0 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
        >
          Debug Code
        </button>
      )}
    </header>
  );
}
