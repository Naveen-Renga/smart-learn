import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, CheckCircle2, History, Target, ArrowRight } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { assessmentService } from '../../services/assessmentService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function AssessmentsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('all');
  const [assessments, setAssessments] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([assessmentService.listAssessments(), assessmentService.getHistory()])
      .then(([a, h]) => {
        setAssessments(a);
        setHistory(h);
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const roleAssessments = assessments.filter((a) => a.in_target_role);
  const shown = tab === 'role' ? roleAssessments : assessments;

  return (
    <DashboardLayout title="Skill Assessments" subtitle="Pass any skill assessment with 70%+ to mark that skill as verified Completed">
      <div className="space-y-6">
        <div className="inline-flex rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1">
          <button
            onClick={() => setTab('role')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${tab === 'role' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
          >
            Target Role ({roleAssessments.length})
          </button>
          <button
            onClick={() => setTab('all')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${tab === 'all' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
          >
            All Assessments ({assessments.length})
          </button>
          <button
            onClick={() => setTab('history')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${tab === 'history' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
          >
            Attempt History ({history.length})
          </button>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : tab === 'history' ? (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Skill</th>
                    <th className="px-5 py-3.5 font-semibold">Score</th>
                    <th className="px-5 py-3.5 font-semibold">Correct</th>
                    <th className="px-5 py-3.5 font-semibold">Result</th>
                    <th className="px-5 py-3.5 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-400">
                        <History className="w-6 h-6 mx-auto mb-2 opacity-50" /> No assessment attempts yet.
                      </td>
                    </tr>
                  ) : (
                    history.map((att) => (
                      <tr key={att.id}>
                        <td className="px-5 py-4 font-semibold text-slate-900 dark:text-white">{att.skill_name}</td>
                        <td className="px-5 py-4 font-bold">{att.score}%</td>
                        <td className="px-5 py-4 text-xs text-slate-500">{att.correct_count} / {att.total_questions}</td>
                        <td className="px-5 py-4">
                          <StatusBadge status={att.passed ? 'Completed' : 'Needs Improvement'} label={att.passed ? 'Passed' : 'Retry'} />
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-500">{(att.submitted_at || '').slice(0, 10)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {shown.map((a) => (
              <div key={a.id} className="card p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {a.category}
                    </span>
                    {a.in_target_role && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                        <Target className="w-3 h-3" /> Role Skill
                      </span>
                    )}
                  </div>
                  {a.passed && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{a.skill_name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {a.question_count} questions • Passing score: {a.passing_score}%
                </p>
                {a.best_score !== null && a.best_score !== undefined && (
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Best score: <strong>{a.best_score}%</strong> ({a.attempts_count} attempt{a.attempts_count === 1 ? '' : 's'})
                  </p>
                )}
                <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800">
                  <Link to={`/assessments/${a.id}`} className={`${a.passed ? 'btn-secondary' : 'btn-primary'} w-full py-2 text-xs`}>
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    {a.passed ? 'Retake Assessment' : 'Start Assessment'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
