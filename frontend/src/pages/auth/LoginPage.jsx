import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Sun, Moon, ShieldCheck } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.full_name}!`);
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (!user.target_role_id) {
        navigate('/onboarding', { replace: true });
      } else {
        const dest = location.state?.from?.pathname || '/dashboard';
        navigate(dest, { replace: true });
      }
    } catch (err) {
      setError(getApiError(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-indigo-900 via-indigo-800 to-blue-900 text-white relative overflow-hidden">
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="text-2xl font-bold tracking-tight">Smart<span className="text-cyan-300">Learn</span></span>
          </Link>
        </div>
        <div className="relative z-10 space-y-5 max-w-md">
          <h2 className="text-3xl font-extrabold leading-tight">
            Pick up right where your career roadmap left off.
          </h2>
          <p className="text-indigo-100 text-sm leading-relaxed">
            Review your verified skill completion, jump back into active lessons, attempt assessments, and download fresh PDF reports.
          </p>
          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-cyan-200">
              <ShieldCheck className="w-4 h-4" /> Protected Workspace Access
            </div>
            <p className="text-indigo-100/90">
              Passwords are stored securely using Werkzeug salted PBKDF2-SHA256 hashing. Admin credentials are documented in README for prototype review.
            </p>
          </div>
        </div>
        <p className="relative z-10 text-xs text-indigo-200/70">SmartLearn — Local Prototype Edition</p>
      </div>

      <div className="flex flex-col items-center justify-center p-6 sm:p-10 relative">
        <button
          onClick={toggleTheme}
          className="absolute top-6 right-6 p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link to="/"><BrandLogo /></Link>
          </div>
          <div className="card p-7 sm:p-8 shadow-soft">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in to SmartLearn</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Enter your account credentials to continue.
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  className="input-field"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="input-field pr-10"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3 mt-2">
                <LogIn className="w-4 h-4" />
                {submitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Don't have an account?{' '}
              <Link to="/register" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                Create a learner account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
