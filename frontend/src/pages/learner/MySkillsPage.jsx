import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Award, ClipboardCheck, BookOpen, ShieldAlert } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { learnerService } from '../../services/learnerService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function MySkillsPage() {
  const { showToast } = useToast();
  const [mySkills, setMySkills] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [customName, setCustomName] = useState('');
  const [proficiency, setProficiency] = useState('Beginner');
  const [adding, setAdding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = () => {
    Promise.all([learnerService.getMySkills(), learnerService.getAllSkills()])
      .then(([mine, all]) => {
        setMySkills(mine);
        setCatalog(all.skills || []);
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!selectedSkillId && !customName.trim()) {
      showToast('Select a skill from the list or type a skill name.', 'error');
      return;
    }
    setAdding(true);
    try {
      await learnerService.addSkill({
        skill_id: selectedSkillId || undefined,
        skill_name: selectedSkillId ? undefined : customName.trim(),
        proficiency,
      });
      setSelectedSkillId('');
      setCustomName('');
      setProficiency('Beginner');
      showToast('Skill saved! Pass its assessment to verify mastery.');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleProficiencyChange = async (id, nextProf) => {
    try {
      await learnerService.updateSkill(id, { proficiency: nextProf });
      showToast('Proficiency updated.');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await learnerService.deleteSkill(deleteTarget.id);
      showToast(`Removed ${deleteTarget.skill_name}.`, 'info');
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  return (
    <DashboardLayout title="My Skills" subtitle="Add, update, and verify your technical competencies">
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
            <strong>Verification policy:</strong> Self-declared skills are saved as <em>Unverified</em> / <em>Assessment Pending</em>. They only count toward your career completion percentage after passing the skill assessment (70%+) or receiving trainer verification.
          </p>
        </div>

        {/* Add Skill Form */}
        <form onSubmit={handleAdd} className="card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-600" /> Add Existing Skill
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Choose from Catalog</label>
              <select
                className="input-field"
                value={selectedSkillId}
                onChange={(e) => { setSelectedSkillId(e.target.value); if (e.target.value) setCustomName(''); }}
              >
                <option value="">-- Select skill --</option>
                {catalog.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.category})</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Or Type Skill Name</label>
              <input
                className="input-field"
                placeholder="e.g., Python, SQL..."
                value={customName}
                onChange={(e) => { setCustomName(e.target.value); if (e.target.value) setSelectedSkillId(''); }}
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Proficiency Level</label>
              <select className="input-field" value={proficiency} onChange={(e) => setProficiency(e.target.value)}>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div className="md:col-span-2 flex items-end">
              <button type="submit" disabled={adding} className="btn-primary w-full py-2.5">
                <Plus className="w-4 h-4" /> {adding ? 'Adding...' : 'Add Skill'}
              </button>
            </div>
          </div>
        </form>

        {/* Skills Grid */}
        {loading ? (
          <LoadingSpinner />
        ) : mySkills.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No skills added yet"
            description="Start by adding the skills you already know above so SmartLearn can map them against your target role."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {mySkills.map((s) => (
              <div key={s.id} className="card p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{s.skill_name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{s.category}</p>
                  </div>
                  <button
                    onClick={() => setDeleteTarget(s)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                    aria-label={`Remove ${s.skill_name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={s.is_completed_verified ? 'Completed' : s.status} />
                  <StatusBadge status={s.verification_status} />
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-500 font-medium">Self-assessed level</span>
                  <select
                    value={s.proficiency}
                    onChange={(e) => handleProficiencyChange(s.id, e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                {s.best_score !== null && s.best_score !== undefined && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Best assessment score: <strong className="text-slate-900 dark:text-white">{s.best_score}%</strong>
                  </p>
                )}

                <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  {s.assessment_id && (
                    <Link to={`/assessments/${s.assessment_id}`} className="btn-primary flex-1 py-2 text-xs">
                      <ClipboardCheck className="w-3.5 h-3.5" /> {s.is_completed_verified ? 'Retake Quiz' : 'Verify Skill'}
                    </Link>
                  )}
                  {s.related_course_id && (
                    <Link to={`/courses/${s.related_course_id}`} className="btn-secondary flex-1 py-2 text-xs">
                      <BookOpen className="w-3.5 h-3.5" /> Course
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove skill?"
        message={`Are you sure you want to remove "${deleteTarget?.skill_name}" from your skill profile?`}
        confirmLabel="Remove"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
