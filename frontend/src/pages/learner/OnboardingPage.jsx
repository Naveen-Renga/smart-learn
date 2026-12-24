import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Target, CheckCircle2, ArrowRight, Layers, Sparkles } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { learnerService } from '../../services/learnerService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function OnboardingPage() {
  const { user, updateUserLocal } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [roles, setRoles] = useState([]);
  const [skills, setSkills] = useState([]);
  const [selectedRoleId, setSelectedRoleId] = useState(user?.target_role_id || '');
  const [selectedSkills, setSelectedSkills] = useState({}); // skill_id -> proficiency
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([learnerService.getRoles(), learnerService.getAllSkills()])
      .then(([r, s]) => {
        setRoles(r);
        setSkills(s.skills || []);
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const selectedRole = roles.find((r) => r.id === selectedRoleId);

  const toggleSkill = (skillId) => {
    setSelectedSkills((prev) => {
      const next = { ...prev };
      if (next[skillId]) {
        delete next[skillId];
      } else {
        next[skillId] = 'Beginner';
      }
      return next;
    });
  };

  const setSkillProf = (skillId, proficiency) => {
    setSelectedSkills((prev) => ({ ...prev, [skillId]: proficiency }));
  };

  const handleFinish = async () => {
    if (!selectedRoleId) {
      showToast('Please select a target career role.', 'error');
      return;
    }
    setSaving(true);
    try {
      const profData = await learnerService.updateProfile({
        target_role_id: selectedRoleId,
        onboarding_completed: true,
      });
      updateUserLocal(profData.user);

      // Save each selected existing skill as self-assessed
      const entries = Object.entries(selectedSkills);
      for (const [skillId, proficiency] of entries) {
        await learnerService.addSkill({ skill_id: skillId, proficiency });
      }
      showToast('Workspace personalized! Let’s review your skill gap.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <LoadingSpinner label="Loading career roles..." />
      </div>
    );
  }

  const skillOptions = selectedRole?.required_skills?.length
    ? selectedRole.required_skills
    : skills.slice(0, 12);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <BrandLogo showTagline />
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className={`px-3 py-1 rounded-full ${step === 1 ? 'bg-indigo-600 text-white' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'}`}>
              1. Career Goal
            </span>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className={`px-3 py-1 rounded-full ${step === 2 ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}`}>
              2. Existing Skills
            </span>
          </div>
        </div>

        {step === 1 ? (
          <div className="space-y-6">
            <div className="text-center max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-3">
                <Sparkles className="w-3.5 h-3.5" /> Welcome, {user?.full_name}
              </div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Choose your target career role</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                SmartLearn compares your skills against this role’s required competencies. You can change your goal anytime.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {roles.map((role) => {
                const active = selectedRoleId === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRoleId(role.id)}
                    className={`card p-5 text-left transition-all border-2 ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/30 shadow-soft'
                        : 'border-slate-200/80 dark:border-slate-800 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {role.category}
                      </span>
                      {active ? (
                        <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />
                      ) : (
                        <Target className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-3">{role.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{role.description}</p>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-3">
                      {role.skill_count} required skills
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => {
                  if (!selectedRoleId) {
                    showToast('Select a career role to continue.', 'error');
                    return;
                  }
                  setStep(2);
                }}
                className="btn-primary px-6 py-3"
              >
                Continue to Skills <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="text-center max-w-2xl mx-auto">
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                Which <span className="text-indigo-600 dark:text-indigo-400">{selectedRole?.name}</span> skills do you already know?
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                Self-declared skills are saved as <strong>Assessment Pending</strong> until you pass an assessment (70%+) or receive trainer verification.
              </p>
            </div>

            <div className="card p-6 grid grid-cols-1 md:grid-cols-2 gap-3">
              {skillOptions.map((s) => {
                const chosen = Boolean(selectedSkills[s.id]);
                return (
                  <div
                    key={s.id}
                    className={`rounded-xl border p-4 flex items-center justify-between gap-3 transition-all ${
                      chosen
                        ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSkill(s.id)}
                      className="flex items-center gap-3 text-left flex-1 min-w-0"
                    >
                      <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${chosen ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 dark:border-slate-600'}`}>
                        {chosen && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{s.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{s.category}</p>
                      </div>
                    </button>
                    {chosen && (
                      <select
                        value={selectedSkills[s.id]}
                        onChange={(e) => setSkillProf(s.id, e.target.value)}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between">
              <button onClick={() => setStep(1)} className="btn-secondary">Back</button>
              <button onClick={handleFinish} disabled={saving} className="btn-primary px-6 py-3">
                <Layers className="w-4 h-4" />
                {saving ? 'Saving workspace...' : 'Launch My Dashboard'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
