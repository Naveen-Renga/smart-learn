import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, Target, Award, BookOpen } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import ProgressBar from '../../components/common/ProgressBar';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { learnerService } from '../../services/learnerService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function ProfilePage() {
  const { updateUserLocal } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = () => {
    learnerService
      .getProfile()
      .then((d) => {
        setProfile(d);
        setFullName(d.user.full_name || '');
        setBio(d.user.bio || '');
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await learnerService.updateProfile({ full_name: fullName, bio });
      updateUserLocal(res.user);
      showToast('Profile updated successfully.');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="My Profile" subtitle="Manage your learner identity, bio, and verified accomplishments">
      {loading || !profile ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-6">
            <div className="card p-6 text-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white text-2xl font-extrabold flex items-center justify-center mx-auto shadow-soft">
                {profile.user.avatar_initials}
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-4">{profile.user.full_name}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{profile.user.email}</p>
              <div className="mt-3 flex justify-center">
                <StatusBadge status={profile.user.role === 'admin' ? 'Advanced' : 'Intermediate'} label={profile.user.role.toUpperCase()} />
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3 text-left">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 inline-flex items-center gap-1.5"><Target className="w-3.5 h-3.5" /> Target Goal</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{profile.target_role?.name || 'Not selected'}</span>
                </div>
                <ProgressBar value={profile.overall_progress} label="Verified Progress" />
                <Link to="/career-goals" className="btn-secondary w-full py-2 text-xs">
                  Change Career Goal
                </Link>
              </div>
            </div>

            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-500" /> Completed Courses ({profile.completed_courses.length})
              </h3>
              {profile.completed_courses.length === 0 ? (
                <p className="text-xs text-slate-500">No completed courses yet.</p>
              ) : (
                <ul className="space-y-2">
                  {profile.completed_courses.map((c) => (
                    <li key={c.id} className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                      <span className="truncate">{c.course.title}</span>
                      <StatusBadge status="completed" />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <form onSubmit={handleSave} className="card p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Profile Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label>
                  <input className="input-field" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
                  <input className="input-field opacity-70 cursor-not-allowed" value={profile.user.email} disabled />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Short Bio</label>
                <textarea
                  rows={3}
                  className="input-field resize-none"
                  placeholder="Tell trainers about your background and learning goals..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={saving} className="btn-primary">
                  <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>

            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-indigo-500" /> My Skills ({profile.skills.length})
                </h3>
                <Link to="/skills" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                  Manage Skills
                </Link>
              </div>
              {profile.skills.length === 0 ? (
                <p className="text-sm text-slate-500">You haven't added any skills yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {profile.skills.map((s) => (
                    <div key={s.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{s.skill_name}</p>
                        <p className="text-xs text-slate-500">{s.category}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <StatusBadge status={s.proficiency} />
                        <StatusBadge status={s.verification_status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
