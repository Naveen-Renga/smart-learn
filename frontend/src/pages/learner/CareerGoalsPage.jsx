import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Target, ArrowRight } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { learnerService } from '../../services/learnerService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function CareerGoalsPage() {
  const { user, updateUserLocal } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    learnerService
      .getRoles()
      .then(setRoles)
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const selectRole = async (role) => {
    setSavingId(role.id);
    try {
      const res = await learnerService.updateProfile({ target_role_id: role.id, onboarding_completed: true });
      updateUserLocal(res.user);
      showToast(`Career goal updated to ${role.name}. Skill gaps recalculated!`);
      navigate('/skill-gap');
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <DashboardLayout title="Career Goal Selection" subtitle="Select your primary target role to recalculate skill gaps and recommendations">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {roles.map((role) => {
            const active = user?.target_role_id === role.id;
            return (
              <div
                key={role.id}
                className={`card p-6 flex flex-col border-2 transition-all ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/30 dark:bg-indigo-950/25 shadow-soft'
                    : 'border-slate-200/80 dark:border-slate-800 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                    {role.category}
                  </span>
                  {active && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" /> Current Goal
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-3">{role.name}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 flex-1">{role.description}</p>
                {role.avg_salary_range && (
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-3">
                    Typical range (illustrative): <strong className="text-slate-700 dark:text-slate-200">{role.avg_salary_range}</strong>
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {role.required_skills?.map((s) => (
                    <span key={s.id} className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {s.name}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => selectRole(role)}
                  disabled={savingId === role.id}
                  className={`mt-5 w-full ${active ? 'btn-secondary' : 'btn-primary'}`}
                >
                  <Target className="w-4 h-4" />
                  {savingId === role.id ? 'Updating...' : active ? 'View Skill Gap' : 'Set as Target Goal'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
