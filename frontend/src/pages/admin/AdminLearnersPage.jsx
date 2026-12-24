import React, { useEffect, useState } from 'react';
import { Search, ShieldCheck, XCircle, Eye, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import ProgressBar from '../../components/common/ProgressBar';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function AdminLearnersPage() {
  const { showToast } = useToast();
  const [learners, setLearners] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [verifyingId, setVerifyingId] = useState(null);

  const load = (q = search) => {
    setLoading(true);
    adminService
      .listLearners(q)
      .then(setLearners)
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openDetail = async (id) => {
    try {
      const detail = await adminService.getLearner(id);
      setSelected(detail);
      setNote('');
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleVerify = async (learnerSkillId, decision) => {
    setVerifyingId(learnerSkillId);
    try {
      await adminService.verifySkill(learnerSkillId, decision, note);
      showToast(`Skill ${decision === 'approved' ? 'verified' : 'marked for improvement'}!`);
      await openDetail(selected.learner.id);
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <DashboardLayout title="Learner Management & Verification" subtitle="Inspect learner progress, career goals, and verify submitted skills">
      <div className="space-y-5">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input-field pl-9"
            placeholder="Search learners by name or email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); load(e.target.value); }}
          />
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Learner</th>
                    <th className="px-5 py-3.5">Career Goal</th>
                    <th className="px-5 py-3.5">Verified Progress</th>
                    <th className="px-5 py-3.5">Enrollments</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {learners.length === 0 ? (
                    <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-400">No learners found.</td></tr>
                  ) : (
                    learners.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900 dark:text-white">{l.full_name}</p>
                          <p className="text-xs text-slate-500">{l.email}</p>
                        </td>
                        <td className="px-5 py-4 text-xs font-medium">{l.target_role_name}</td>
                        <td className="px-5 py-4 w-48">
                          <ProgressBar value={l.completion_percentage} height="h-2" />
                        </td>
                        <td className="px-5 py-4 text-xs">{l.enrollments_count} courses</td>
                        <td className="px-5 py-4 text-right">
                          <button onClick={() => openDetail(l.id)} className="btn-secondary py-1.5 px-3 text-xs">
                            <Eye className="w-3.5 h-3.5" /> Inspect / Verify
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Learner Verification Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{selected.learner.full_name}</h2>
                <p className="text-xs text-slate-500">
                  {selected.learner.email} • Goal: {selected.skill_gap?.target_role?.name || 'Not selected'} ({selected.skill_gap?.completion_percentage || 0}%)
                </p>
              </div>
              <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Trainer Verification Note (optional)</label>
                <input
                  className="input-field"
                  placeholder="e.g., Reviewed practical lab submission"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              <div>
                <h3 className="text-sm font-bold mb-3">Learner Skills ({selected.skills.length})</h3>
                {selected.skills.length === 0 ? (
                  <p className="text-xs text-slate-400">This learner hasn't added any skills yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {selected.skills.map((s) => (
                      <div key={s.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold">{s.skill_name}</p>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            <StatusBadge status={s.proficiency} />
                            <StatusBadge status={s.verification_status} />
                            {s.best_score != null && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                                Quiz: {s.best_score}%
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            disabled={verifyingId === s.id}
                            onClick={() => handleVerify(s.id, 'approved')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" /> Verify
                          </button>
                          <button
                            disabled={verifyingId === s.id}
                            onClick={() => handleVerify(s.id, 'rejected')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 text-xs font-semibold"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
