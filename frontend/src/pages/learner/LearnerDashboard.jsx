import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Target,
  BookOpen,
  Award,
  ArrowRight,
  Clock,
  Activity,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import ProgressBar from '../../components/common/ProgressBar';
import CourseCard from '../../components/courses/CourseCard';
import { DashboardSkeleton } from '../../components/common/LoadingSkeleton';
import { learnerService } from '../../services/learnerService';
import { courseService } from '../../services/courseService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

const PIE_COLORS = {
  Completed: '#10b981',
  'Assessment Pending': '#f59e0b',
  Learning: '#3b82f6',
  'Needs Improvement': '#f43f5e',
  'Not Started': '#94a3b8',
};

export default function LearnerDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState(null);

  const load = () => {
    setLoading(true);
    learnerService
      .getDashboard()
      .then(setData)
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleEnroll = async (courseId) => {
    setEnrollingId(courseId);
    try {
      await courseService.enroll(courseId);
      showToast('Enrolled in course! Start learning whenever ready.');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.full_name?.split(' ')[0] || 'Learner'}`}
      subtitle="Track your verified career readiness and recommended next steps"
    >
      {loading || !data ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          {/* Top Hero Progress Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-blue-700 p-6 sm:p-7 text-white shadow-soft relative overflow-hidden">
            <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-cyan-400/15 blur-2xl" />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
                  <Sparkles className="w-3.5 h-3.5" />
                  {data.skill_gap?.has_target_role
                    ? `Target Career Role: ${data.skill_gap.target_role.name}`
                    : 'No Target Career Role Selected'}
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {data.skill_gap?.has_target_role
                    ? `${data.overall_progress}% Career Ready`
                    : 'Choose a career goal to begin'}
                </h2>
                <p className="text-sm text-indigo-100">
                  {data.skill_gap?.has_target_role
                    ? `${data.completed_skills} of ${data.total_required_skills} required skills verified through assessment or trainer review.`
                    : 'Select one of 10 career roles so SmartLearn can calculate your skill gaps and recommend tailored courses.'}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <Link
                  to="/career-goals"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
                >
                  {data.skill_gap?.has_target_role ? 'Change Career Goal' : 'Select Career Goal'}
                </Link>
                <Link
                  to="/skill-gap"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white text-indigo-900 hover:bg-indigo-50 px-4 py-2.5 text-sm font-semibold transition-colors"
                >
                  View Skill Gap <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            {data.skill_gap?.has_target_role && (
              <div className="relative z-10 mt-5">
                <div className="h-2.5 w-full rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-emerald-300 transition-all duration-700"
                    style={{ width: `${Math.min(100, data.overall_progress)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* KPI Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label="Completed Skills"
              value={data.completed_skills}
              subtitle={`Out of ${data.total_required_skills} required`}
              icon={CheckCircle2}
              color="emerald"
            />
            <StatCard
              label="Missing Skills"
              value={data.missing_skills}
              subtitle={`${data.skills_in_progress} currently in progress`}
              icon={Target}
              color="rose"
            />
            <StatCard
              label="Courses Enrolled"
              value={data.courses_enrolled}
              subtitle={`${data.courses_completed} completed • ${data.lessons_completed} lessons done`}
              icon={BookOpen}
              color="blue"
            />
            <StatCard
              label="Avg Assessment Score"
              value={`${data.average_assessment_score}%`}
              subtitle={`${data.total_assessment_attempts} attempts recorded`}
              icon={Award}
              color="violet"
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="card p-6 lg:col-span-7">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Weekly Learning Activity</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Lessons completed and assessments taken over the last 7 days</p>
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weekly_activity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-15" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.92)',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="lessons" name="Lessons" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="assessments" name="Assessments" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-6 lg:col-span-5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Skill Completion Status</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Breakdown of required role skills</p>
              {data.skill_status_chart?.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.skill_status_chart}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {data.skill_status_chart.map((entry) => (
                          <Cell key={entry.name} fill={PIE_COLORS[entry.name] || '#64748b'} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-center text-sm text-slate-400">
                  <Target className="w-8 h-8 mb-2 opacity-50" />
                  Select a career role to see your skill distribution chart.
                </div>
              )}
            </div>
          </div>

          {/* Continue Learning & Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="card p-6 lg:col-span-7">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Continue Learning</h3>
                <Link to="/courses" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                  All Courses
                </Link>
              </div>
              {data.continue_learning?.length > 0 ? (
                <div className="space-y-3">
                  {data.continue_learning.map((enr) => (
                    <Link
                      key={enr.id}
                      to={`/courses/${enr.course_id}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{enr.course.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {enr.completed_lessons} / {enr.total_lessons} lessons completed • {enr.course.skill_name}
                        </p>
                      </div>
                      <div className="w-full sm:w-40 shrink-0">
                        <ProgressBar value={enr.progress_percent} height="h-2" />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                  <p className="text-sm text-slate-500 dark:text-slate-400">No active courses yet. Enroll in a recommended course below!</p>
                </div>
              )}
            </div>

            <div className="card p-6 lg:col-span-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Activity</h3>
                <Activity className="w-4 h-4 text-slate-400" />
              </div>
              {data.recent_activities?.length > 0 ? (
                <ul className="space-y-3">
                  {data.recent_activities.slice(0, 6).map((act) => (
                    <li key={act.id} className="flex items-start gap-3 text-xs">
                      <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{act.title}</p>
                        <p className="text-slate-500 dark:text-slate-400 truncate">{act.description}</p>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {(act.created_at || '').slice(5, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-400 text-center py-6">No recorded activity yet.</p>
              )}
            </div>
          </div>

          {/* Recommended Courses */}
          {data.recommended_courses?.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Recommended for Your Skill Gaps</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Ranked by deterministic rule-based priority for your target role</p>
                </div>
                <Link to="/recommendations" className="btn-secondary py-2 text-xs">
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {data.recommended_courses.map((rec) => (
                  <CourseCard
                    key={rec.id}
                    course={rec}
                    recommendation={rec}
                    onEnroll={handleEnroll}
                    enrolling={enrollingId === rec.id}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
