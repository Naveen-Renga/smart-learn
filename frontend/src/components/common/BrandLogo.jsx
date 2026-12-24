import React from 'react';
import { GraduationCap } from 'lucide-react';

export default function BrandLogo({ size = 'md', showTagline = false }) {
  const iconWrap = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-9 h-9 rounded-xl';
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const titleSize = size === 'sm' ? 'text-base' : 'text-lg';
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className={`${iconWrap} bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-600 flex items-center justify-center text-white shadow-sm`}>
        <GraduationCap className={iconSize} />
      </div>
      <div className="leading-tight">
        <span className={`${titleSize} font-bold tracking-tight text-slate-900 dark:text-white`}>
          Smart<span className="text-indigo-600 dark:text-indigo-400">Learn</span>
        </span>
        {showTagline && (
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Skill Gap & LMS Platform
          </p>
        )}
      </div>
    </div>
  );
}
