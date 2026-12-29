import { useState, type FormEvent } from 'react';
import { ArrowRight, Code2, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../shared/types';
import { api, ApiError, setAuthToken } from '../services/api';

interface AuthViewProps {
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const switchMode = (next: 'login' | 'signup') => {
    setMode(next);
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const response =
        mode === 'signup'
          ? await api.auth.signup(name.trim(), email.trim(), password)
          : await api.auth.login(email.trim(), password);

      setAuthToken(response.token);
      onAuthenticated(response.user);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Something went wrong while signing in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#0B1120] lg:grid-cols-12">
      {/* Left Form Panel */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-5 lg:px-14 lg:py-12">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <Code2 className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            AI Code Doctor
          </span>
        </div>

        <div className="mx-auto my-12 w-full max-w-md lg:my-0">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold tracking-tight text-white text-balance">
              {mode === 'login' ? 'Sign in to your workspace' : 'Create your account'}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
              {mode === 'login'
                ? 'Access your debugging sessions, code explanations, optimization reports, and generated test suites.'
                : 'Start debugging Python, Java, JavaScript, and C++ code with Google Gemini AI.'}
            </p>
          </div>

          {/* Mode Segmented Toggle */}
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg border border-[#1E293B] bg-[#111827] p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`whitespace-nowrap rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'login'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`whitespace-nowrap rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'signup'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-lg border border-[#1E293B] bg-[#111827] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#3B82F6] focus:outline-none"
                  required
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full rounded-lg border border-[#1E293B] bg-[#111827] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#3B82F6] focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-xs font-medium text-slate-300">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                  className="w-full rounded-lg border border-[#1E293B] bg-[#111827] py-2.5 pl-3.5 pr-10 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#3B82F6] focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                </>
              ) : (
                <>
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#8B5CF6]" />
            <span>Passwords are salted and hashed on the server. Sessions stay protected in memory.</span>
          </p>
        </div>

        <div className="text-xs text-slate-500">
          AI Code Doctor · Smart Code Debugging Assistant
        </div>
      </div>

      {/* Right Visual Panel */}
      <div className="relative hidden overflow-hidden border-l border-[#1E293B] bg-gradient-to-br from-[#0F172A] via-[#131C33] to-[#1A1635] lg:col-span-7 lg:flex lg:flex-col lg:justify-end">
        <img
          src="/src/assets/images/auth_code_studio_1798563949230.jpg"
          alt="Minimal dark software engineering workstation displaying code analysis structures"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-75"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/55 to-[#0B1120]/20"
        />

        <div className="relative z-10 p-12 xl:p-16">
          <p className="text-xs font-medium tracking-wide text-[#93C5FD]">
            Python · Java · JavaScript · C++
          </p>
          <h2 className="mt-3 max-w-xl font-display text-3xl font-semibold leading-tight text-white text-balance">
            Find bugs faster, understand every line, and ship cleaner programs.
          </h2>
          <div className="mt-8 grid max-w-xl grid-cols-2 gap-6 border-t border-white/10 pt-6 text-sm">
            <div>
              <div className="font-semibold text-white">Structured Debugging</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Pinpoints syntax and logical errors with exact line numbers and plain-English fixes.
              </p>
            </div>
            <div>
              <div className="font-semibold text-white">Optimization & Tests</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Compares time and space complexity while generating edge-case test suites.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
