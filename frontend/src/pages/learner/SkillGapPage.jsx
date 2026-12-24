import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Target, CheckCircle2, AlertTriangle, BookOpen, ClipboardCheck, ArrowRight } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import ProgressBar from '../../components/common/ProgressBar';
import EmptyState from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { learnerService } from '../../services/learnerService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function SkillGapPage() {
  const { showToast } = useToast();
  const [gap, setGap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');

  useEffect(() => {
    learnerService
      .getSkillGap()
      .then(setGap)
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) {
    return (
      <DashboardLayout title="Skill Gap Analysis">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  if (!gap?.has_target_role) {
    return (
      <DashboardLayout title="Skill Gap Analysis">
        <EmptyState
          icon={Target}
          title="No target career role selected"
          description="Select a career role first so SmartLearn can compare your existing skills against role requirements."
          action={<Link to="/career-goals" className="btn-primary">Select Career Role</Link>}
        />
      </DashboardLayout>
    );
  }

  const filterList = () => {
    if (tab === 'completed') return gap.completed_skills;
    if (tab === 'missing') return gap.missing_skills;
    if (tab === 'matched') return gap.matched_skills;
    if (tab === 'improvement') return gap.skills_requiring_improvement;
    return gap.required_skills;
  };

  return (
    <DashboardLayout
      title="Skill Gap Analysis"
      subtitle={`Target Role: ${gap.target_role.name} • Verified passing threshold: ${gap.passing_score}%`}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Total Required" value={gap.total_required} subtitle={gap.target_role.name} icon={Target} color="indigo" />
          <StatCard label="Verified Completed" value={gap.completed_count} subtitle={`${gap.completion_percentage}% completion`} icon={CheckCircle2} color="emerald" />
          <StatCard label="Matched Skills" value={gap.matched_count} subtitle="Self-declared or verified" icon={ClipboardCheck} color="blue" />
          <StatCard label="Missing Verification" value={gap.missing_count} subtitle={`${gap.needs_improvement_count} need improvement`} icon={AlertTriangle} color="rose" />
        </div>

        <div className="card p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Role Completion Formula</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                (Completed Required Skills ÷ Total Required Skills) × 100 = ({gap.completed_count} ÷ {gap.total_required}) × 100 = <strong>{gap.completion_percentage}%</strong>
              </p>
            </div>
            <Link to="/recommendations" className="btn-primary py-2 text-xs self-start sm:self-auto">
              Recommended Courses <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <ProgressBar value={gap.completion_percentage} height="h-3" />
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All Required (${gap.total_required})` },
            { id: 'missing', label: `Missing / Unverified (${gap.missing_count})` },
            { id: 'matched', label: `Matched (${gap.matched_count})` },
            { id: 'completed', label: `Completed (${gap.completed_count})` },
            { id: 'improvement', label: `Needs Improvement (${gap.needs_improvement_count})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
                tab === t.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Skill</th>
                  <th className="px-5 py-3.5 font-semibold">Category</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Verification</th>
                  <th className="px-5 py-3.5 font-semibold">Best Score</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Next Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filterList().length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-400">
                      No skills in this category yet.
                    </td>
                  </tr>
                ) : (
                  filterList().map((s) => (
                    <tr key={s.skill_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-4 font-semibold text-slate-900 dark:text-white">{s.name}</td>
                      <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">{s.category}</td>
                      <td className="px-5 py-4"><StatusBadge status={s.status} /></td>
                      <td className="px-5 py-4"><StatusBadge status={s.verification_status} /></td>
                      <td className="px-5 py-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {s.best_score !== null && s.best_score !== undefined ? `${s.best_score}%` : '—'}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {s.course_id && (
                            <Link to={`/courses/${s.course_id}`} className="btn-secondary py-1.5 px-3 text-xs">
                              <BookOpen className="w-3.5 h-3.5" /> Learn
                            </Link>
                          )}
                          {s.assessment_id && (
                            <Link to={`/assessments/${s.assessment_id}`} className="btn-primary py-1.5 px-3 text-xs">
                              <ClipboardCheck className="w-3.5 h-3.5" /> Assess
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
