import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Award, BookOpen, CheckCircle2, Clock, Target, TrendingUp } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import ProgressBar from '../../components/common/ProgressBar';
import { DashboardSkeleton } from '../../components/common/LoadingSkeleton';
import { learnerService } from '../../services/learnerService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function ProgressPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    learnerService
      .getProgress()
      .then(setData)
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <DashboardLayout title="Progress Tracking" subtitle="Live metrics calculated from your stored JSON learning records">
      {loading || !data ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Overall Progress" value={`${data.overall_progress}%`} subtitle={`${data.completed_skills}/${data.total_required_skills} verified skills`} icon={TrendingUp} color="indigo" />
            <StatCard label="Skills In Progress" value={data.skills_in_progress} subtitle={`${data.needs_improvement_skills} need improvement`} icon={Target} color="amber" />
            <StatCard label="Courses Completed" value={`${data.courses_completed}/${data.courses_enrolled}`} subtitle={`${data.lessons_completed} lessons completed`} icon={BookOpen} color="blue" />
            <StatCard label="Recorded Study Time" value={`${data.recorded_minutes} min`} subtitle="Logged from active lessons" icon={Clock} color="cyan" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <StatCard label="Avg Assessment Score" value={`${data.average_assessment_score}%`} subtitle={`${data.passed_assessments} passed out of ${data.total_assessment_attempts}`} icon={Award} color="violet" />
            <StatCard label="Completed Skills" value={data.completed_skills} subtitle={`${data.missing_skills} remaining`} icon={CheckCircle2} color="emerald" />
          </div>

          <div className="card p-6">
            <ProgressBar value={data.overall_progress} label="Career Goal Readiness" height="h-3.5" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Course Completion (%)</h3>
              <p className="text-xs text-slate-500 mb-4">Lesson completion across your enrolled courses</p>
              {data.course_completion_chart?.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.course_completion_chart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-15" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                      <Tooltip />
                      <Bar dataKey="progress" name="Completion %" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-sm text-slate-400">Enroll in a course to see progress here.</div>
              )}
            </div>

            <div className="card p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Assessment Performance</h3>
              <p className="text-xs text-slate-500 mb-4">Scores across your recent verification attempts</p>
              {data.assessment_performance?.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.assessment_performance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-15" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                      <Tooltip />
                      <Line type="monotone" dataKey="score" name="Score %" stroke="#7c3aed" strokeWidth={3} dot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-sm text-slate-400">Attempt an assessment to chart your scores.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
