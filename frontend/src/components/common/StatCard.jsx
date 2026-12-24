import React from 'react';

const ICON_BG = {
  indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400',
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400',
  cyan: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/70 dark:text-cyan-400',
};

export default function StatCard({ label, value, subtitle, icon: Icon, color = 'indigo' }) {
  return (
    <div className="card p-5 hover:border-indigo-200 dark:hover:border-indigo-800/70 transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 truncate">
            {label}
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${ICON_BG[color] || ICON_BG.indigo}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}
