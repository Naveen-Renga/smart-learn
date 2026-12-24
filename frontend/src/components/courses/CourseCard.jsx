import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, BookOpen, User, ArrowRight } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import ProgressBar from '../common/ProgressBar';

const GRADIENTS = {
  indigo: 'from-indigo-600 via-indigo-700 to-blue-700',
  blue: 'from-blue-600 via-blue-700 to-cyan-600',
  violet: 'from-violet-600 via-purple-700 to-indigo-700',
  cyan: 'from-cyan-600 via-sky-700 to-blue-700',
  slate: 'from-slate-700 via-slate-800 to-indigo-900',
};

export default function CourseCard({ course, onEnroll, enrolling = false, recommendation }) {
  const grad = GRADIENTS[course.thumbnail_color] || GRADIENTS.indigo;
  const skillName = recommendation?.related_skill?.name || course.skill_name || 'Core Skill';
  const progress = course.progress_percent ?? 0;

  return (
    <div className="card overflow-hidden flex flex-col hover:shadow-soft hover:border-indigo-200 dark:hover:border-indigo-800/70 transition-all group">
      <div className={`h-28 bg-gradient-to-br ${grad} p-4 flex flex-col justify-between relative overflow-hidden`}>
        <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/10" />
        <div className="flex items-center justify-between gap-2 relative z-10">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/20 text-white backdrop-blur-sm truncate">
            {skillName}
          </span>
          {recommendation?.priority_label && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white text-indigo-900">
              {recommendation.priority_label}
            </span>
          )}
        </div>
        <h3 className="text-white font-bold text-base leading-snug line-clamp-2 relative z-10">
          {course.title}
        </h3>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
          {recommendation?.relevance_reason || course.description}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={course.difficulty} />
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
            {course.category}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> {course.duration_hours}h
          </span>
          <span className="inline-flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5" /> {course.lesson_count} lessons
          </span>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
          <User className="w-3.5 h-3.5" /> {course.instructor}
        </div>

        {course.is_enrolled && (
          <div className="pt-1">
            <ProgressBar value={progress} label="Course Progress" height="h-2" />
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <Link to={`/courses/${course.id}`} className="btn-secondary flex-1 py-2 text-xs">
            {course.is_enrolled ? 'Continue' : 'Details'}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          {!course.is_enrolled && onEnroll && (
            <button
              onClick={() => onEnroll(course.id)}
              disabled={enrolling}
              className="btn-primary flex-1 py-2 text-xs"
            >
              {enrolling ? 'Enrolling...' : 'Enroll'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
