import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Filter, Search, Target } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import CourseCard from '../../components/courses/CourseCard';
import EmptyState from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { learnerService } from '../../services/learnerService';
import { courseService } from '../../services/courseService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function RecommendationsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    difficulty: 'all',
    category: 'all',
    max_duration: '',
    skill_id: 'all',
  });

  const load = (nextFilters = filters) => {
    setLoading(true);
    const params = {};
    if (nextFilters.search) params.search = nextFilters.search;
    if (nextFilters.difficulty !== 'all') params.difficulty = nextFilters.difficulty;
    if (nextFilters.category !== 'all') params.category = nextFilters.category;
    if (nextFilters.skill_id !== 'all') params.skill_id = nextFilters.skill_id;
    if (nextFilters.max_duration) params.max_duration = nextFilters.max_duration;

    learnerService
      .getRecommendations(params)
      .then(setData)
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleFilterChange = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    load(next);
  };

  const handleEnroll = async (courseId) => {
    setEnrollingId(courseId);
    try {
      await courseService.enroll(courseId);
      showToast('Enrolled in course!');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Recommended Learning Paths"
      subtitle="Rule-based course ranking prioritized by your unverified and missing role skills"
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 flex items-center gap-3 text-xs text-indigo-800 dark:text-indigo-200">
          <Compass className="w-5 h-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span>
            <strong>Transparent Rule-Based Engine:</strong> Courses are matched by missing required skills, boosted when an assessment needs improvement, and automatically exclude courses you have already completed.
          </span>
        </div>

        {/* Filters */}
        <div className="card p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                className="input-field pl-9"
                placeholder="Search courses or skills..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <select className="input-field" value={filters.difficulty} onChange={(e) => handleFilterChange('difficulty', e.target.value)}>
              <option value="all">All Difficulties</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <select className="input-field" value={filters.category} onChange={(e) => handleFilterChange('category', e.target.value)}>
              <option value="all">All Categories</option>
              {(data?.filters?.categories || []).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select className="input-field" value={filters.skill_id} onChange={(e) => handleFilterChange('skill_id', e.target.value)}>
              <option value="all">All Missing Skills</option>
              {(data?.filters?.skills || []).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select className="input-field" value={filters.max_duration} onChange={(e) => handleFilterChange('max_duration', e.target.value)}>
              <option value="">Any Duration</option>
              <option value="6">Under 6 hours</option>
              <option value="10">Under 10 hours</option>
              <option value="14">Under 14 hours</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : !data?.has_target_role ? (
          <EmptyState
            icon={Target}
            title="Select a career goal first"
            description="Recommendations are computed relative to your target career role."
            action={<Link to="/career-goals" className="btn-primary">Choose Career Goal</Link>}
          />
        ) : data.recommendations.length === 0 ? (
          <EmptyState
            icon={Filter}
            title="No matching recommendations"
            description="Try adjusting your filters or take assessments for completed skills."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {data.recommendations.map((rec) => (
              <CourseCard
                key={rec.id}
                course={rec}
                recommendation={rec}
                onEnroll={handleEnroll}
                enrolling={enrollingId === rec.id}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
