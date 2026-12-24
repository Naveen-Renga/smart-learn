import React from 'react';
import { Sun, Moon, Database, ShieldCheck } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();

  return (
    <DashboardLayout title="Settings" subtitle="Configure appearance and review prototype workspace details">
      <div className="max-w-2xl space-y-6">
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Appearance</h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setTheme('light')}
              className={`p-4 rounded-xl border-2 flex items-center gap-3 text-left transition-all ${
                theme === 'light' ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <Sun className="w-5 h-5 text-amber-500" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Light Mode</p>
                <p className="text-xs text-slate-500">Clean neutral surface</p>
              </div>
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`p-4 rounded-xl border-2 flex items-center gap-3 text-left transition-all ${
                theme === 'dark' ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <Moon className="w-5 h-5 text-indigo-400" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Dark Mode</p>
                <p className="text-xs text-slate-500">Easy low-light contrast</p>
              </div>
            </button>
          </div>
        </div>

        <div className="card p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" /> Account Summary
          </h2>
          <div className="text-sm space-y-1.5 text-slate-600 dark:text-slate-300">
            <p><strong>Name:</strong> {user?.full_name}</p>
            <p><strong>Email:</strong> {user?.email}</p>
            <p><strong>Role:</strong> <span className="capitalize">{user?.role}</span></p>
          </div>
        </div>

        <div className="card p-6 space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-500" /> Storage Notice (Prototype)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            SmartLearn stores all persistent records in local JSON files inside <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">backend/data/</code> using atomic file writes and thread locks. This keeps setup simple for a college-level prototype without requiring an external database.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
