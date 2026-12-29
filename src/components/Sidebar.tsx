import {
  BookOpen,
  Bug,
  Code2,
  FlaskConical,
  History,
  LayoutDashboard,
  LogOut,
  X,
  Zap,
} from 'lucide-react';
import type { AuthUser } from '../shared/types';

export type NavPage = 'dashboard' | 'debug' | 'explain' | 'optimize' | 'tests' | 'history';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  user: AuthUser;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  totalAnalyses: number;
}

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', description: 'Overview & stats', icon: LayoutDashboard },
  { id: 'debug', label: 'Code Debugger', description: 'Find & fix bugs', icon: Bug },
  { id: 'explain', label: 'Code Explainer', description: 'Line-by-line guide', icon: BookOpen },
  { id: 'optimize', label: 'Code Optimizer', description: 'Performance tuning', icon: Zap },
  { id: 'tests', label: 'Test Generator', description: 'Unit & edge cases', icon: FlaskConical },
  { id: 'history', label: 'History', description: 'Saved sessions', icon: History },
];

export function Sidebar({
  activePage,
  onNavigate,
  user,
  onLogout,
  mobileOpen,
  onCloseMobile,
  totalAnalyses,
}: SidebarProps) {
  const initials = user.name
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('') || 'U';

  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-[#1E293B] bg-[#0E1525]">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#1E293B] px-5">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <Code2 className="h-4 w-4" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            AI Code Doctor
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1.5 text-slate-400 hover:bg-[#1E293B] hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                isActive
                  ? 'bg-[#1D2B45] text-white'
                  : 'text-slate-400 hover:bg-[#161F32] hover:text-slate-100'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 transition-colors ${
                  isActive ? 'text-[#60A5FA]' : 'text-slate-500 group-hover:text-slate-300'
                }`}
              />
              <span className="flex-1 truncate text-sm font-medium whitespace-nowrap">
                {item.label}
              </span>
              {item.id === 'history' && totalAnalyses > 0 && (
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {totalAnalyses}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div className="shrink-0 border-t border-[#1E293B] p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2E1F4F] font-display text-xs font-semibold text-[#C4B5FD]">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-slate-100">{user.name}</div>
            <div className="truncate text-xs text-slate-500">{user.email}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw]">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
