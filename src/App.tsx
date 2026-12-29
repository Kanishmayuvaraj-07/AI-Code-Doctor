import { useCallback, useEffect, useState } from 'react';
import type { AuthUser, DashboardStats, HistorySession } from './shared/types';
import { api, setAuthToken } from './services/api';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { DebuggerView } from './components/DebuggerView';
import { ExplainerView } from './components/ExplainerView';
import { HistoryView } from './components/HistoryView';
import { OptimizerView } from './components/OptimizerView';
import { Sidebar, type NavPage } from './components/Sidebar';
import { TestGeneratorView } from './components/TestGeneratorView';
import { ToastProvider, useToast } from './components/ToastProvider';
import { TopBar } from './components/TopBar';

function WorkspaceApp() {
  const { notify } = useToast();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [selectedSession, setSelectedSession] = useState<HistorySession | null>(null);

  const refreshStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await api.stats.get();
      setStats(data);
    } catch {
      // Keep previous stats on transient failure
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void refreshStats();
    } else {
      setStats(null);
      setSelectedSession(null);
    }
  }, [user, refreshStats]);

  const handleAuthenticated = (authenticatedUser: AuthUser) => {
    setUser(authenticatedUser);
    setActivePage('dashboard');
    notify(`Welcome, ${authenticatedUser.name}!`, 'success');
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
    } catch {
      // Ignore network error during logout
    }
    setAuthToken(null);
    setUser(null);
    setActivePage('dashboard');
    notify('You have been signed out.', 'info');
  };

  const handleNavigate = (page: NavPage) => {
    if (page !== activePage) {
      setSelectedSession(null);
    }
    setActivePage(page);
  };

  const handleOpenSession = (session: HistorySession) => {
    setSelectedSession(session);
    setActivePage(session.tool);
  };

  if (!user) {
    return <AuthView onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#0B1120] text-[#F1F5F9]">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        user={user}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        totalAnalyses={stats?.totalAnalyses ?? 0}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar
          activePage={activePage}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onQuickDebug={() => handleNavigate('debug')}
        />

        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1360px]">
            {activePage === 'dashboard' && (
              <DashboardView
                user={user}
                stats={stats}
                loading={statsLoading}
                onNavigate={handleNavigate}
                onOpenSession={handleOpenSession}
              />
            )}

            {activePage === 'debug' && (
              <DebuggerView
                initialSession={selectedSession?.tool === 'debug' ? selectedSession : null}
                onAnalysisSaved={refreshStats}
              />
            )}

            {activePage === 'explain' && (
              <ExplainerView
                initialSession={selectedSession?.tool === 'explain' ? selectedSession : null}
                onAnalysisSaved={refreshStats}
              />
            )}

            {activePage === 'optimize' && (
              <OptimizerView
                initialSession={selectedSession?.tool === 'optimize' ? selectedSession : null}
                onAnalysisSaved={refreshStats}
              />
            )}

            {activePage === 'tests' && (
              <TestGeneratorView
                initialSession={selectedSession?.tool === 'tests' ? selectedSession : null}
                onAnalysisSaved={refreshStats}
              />
            )}

            {activePage === 'history' && (
              <HistoryView
                onOpenSession={handleOpenSession}
                onSessionDeleted={refreshStats}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <WorkspaceApp />
    </ToastProvider>
  );
}
