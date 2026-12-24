import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Briefcase, Layers, BookOpen, ShieldCheck, Award, ArrowRight } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import { DashboardSkeleton } from '../../components/common/LoadingSkeleton';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getDashboard()
      .then(setData)
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <DashboardLayout title="Admin Analytics Dashboard" subtitle="Platform-wide learner progress, role distribution, and verification activity">
      {loading || !data ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label="Registered Learners" value={data.total_learners} subtitle={`Avg progress: ${data.average_learner_progress}%`} icon={Users} color="indigo" />
            <StatCard label="Pending Verifications" value={data.pending_verifications} subtitle={`${data.total_verifications} verified so far`} icon={ShieldCheck} color="amber" />
            <StatCard label="Courses & Roles" value={`${data.total_courses} / ${data.total_roles}`} subtitle={`${data.total_skills} canonical skills`} icon={BookOpen} color="blue" />
            <StatCard label="Assessment Pass Rate" value={`${data.assessment_pass_rate}%`} subtitle={`Avg score: ${data.average_assessment_score}% (${data.total_assessment_attempts} attempts)`} icon={Award} color="emerald" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="card p-6 lg:col-span-7">
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Learners by Career Goal</h3>
              <p className="text-xs text-slate-500 mb-4">Distribution of target roles across registered learners</p>
              {data.role_distribution?.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.role_distribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-15" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                      <Tooltip />
                      <Bar dataKey="learners" name="Learners" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-sm text-slate-400">
                  No learner career goals assigned yet.
                </div>
              )}
            </div>

            <div className="card p-6 lg:col-span-5 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Learners</h3>
                <Link to="/admin/learners" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1">
                  Manage <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {data.recent_learners?.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">No registered learners yet.</p>
              ) : (
                <div className="space-y-3 flex-1">
                  {data.recent_learners.map((l) => (
                    <div key={l.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {l.avatar_initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{l.full_name}</p>
                        <p className="text-xs text-slate-500 truncate">{l.email}</p>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">{(l.created_at || '').slice(0, 10)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link to="/admin/roles" className="card p-5 hover:border-indigo-300 transition-colors flex items-center gap-3">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              <div>
                <p className="text-sm font-bold">Manage Career Roles</p>
                <p className="text-xs text-slate-500">Edit required skill mappings</p>
              </div>
            </Link>
            <Link to="/admin/courses" className="card p-5 hover:border-indigo-300 transition-colors flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm font-bold">Manage Courses & Lessons</p>
                <p className="text-xs text-slate-500">Create or update curriculum</p>
              </div>
            </Link>
            <Link to="/admin/skills" className="card p-5 hover:border-indigo-300 transition-colors flex items-center gap-3">
              <Layers className="w-5 h-5 text-violet-600" />
              <div>
                <p className="text-sm font-bold">Manage Skill Catalog</p>
                <p className="text-xs text-slate-500">Standardize canonical skills</p>
              </div>
            </Link>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
