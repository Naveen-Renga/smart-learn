import React from 'react';

export default function ProgressBar({ value = 0, label, showPercent = true, height = 'h-2.5', color = 'indigo' }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const barColor =
    color === 'emerald'
      ? 'from-emerald-500 to-teal-500'
      : color === 'amber'
      ? 'from-amber-500 to-orange-500'
      : 'from-indigo-600 via-blue-600 to-cyan-500';
  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="flex items-center justify-between text-xs font-medium mb-1.5">
          <span className="text-slate-600 dark:text-slate-300">{label}</span>
          {showPercent && <span className="text-slate-900 dark:text-white font-semibold">{clamped}%</span>}
        </div>
      )}
      <div className={`w-full ${height} rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden`}>
        <div
          className={`${height} rounded-full bg-gradient-to-r ${barColor} transition-all duration-500 ease-out`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
