import React, { useEffect, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import CourseCard from '../../components/courses/CourseCard';
import EmptyState from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { courseService } from '../../services/courseService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function CoursesPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('catalog');
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState(null);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('all');
  const [category, setCategory] = useState('all');

  const load = (q = search, diff = difficulty, cat = category) => {
    setLoading(true);
    const params = {};
    if (q) params.search = q;
    if (diff !== 'all') params.difficulty = diff;
    if (cat !== 'all') params.category = cat;
    Promise.all([courseService.listCourses(params), courseService.getEnrollments()])
      .then(([cData, eData]) => {
        setCourses(cData.courses || []);
        setCategories(cData.categories || []);
        setEnrollments(eData || []);
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleEnroll = async (courseId) => {
    setEnrollingId(courseId);
    try {
      await courseService.enroll(courseId);
      showToast('Successfully enrolled!');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setEnrollingId(null);
    }
  };

  const displayed = tab === 'enrolled'
    ? enrollments.map((e) => ({
        ...e.course,
        is_enrolled: true,
        progress_percent: e.progress_percent,
        completed_lessons: e.completed_lessons,
        lesson_count: e.total_lessons,
      }))
    : courses;

  return (
    <DashboardLayout title="Courses & My Learning" subtitle="Browse all structured courses or continue where you left off">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1">
            <button
              onClick={() => setTab('catalog')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${tab === 'catalog' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
            >
              Full Catalog ({courses.length})
            </button>
            <button
              onClick={() => setTab('enrolled')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${tab === 'enrolled' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
            >
              My Enrolled ({enrollments.length})
            </button>
          </div>

          {tab === 'catalog' && (
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  className="input-field pl-9 w-56"
                  placeholder="Search courses..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); load(e.target.value, difficulty, category); }}
                />
              </div>
              <select
                className="input-field w-40"
                value={difficulty}
                onChange={(e) => { setDifficulty(e.target.value); load(search, e.target.value, category); }}
              >
                <option value="all">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <select
                className="input-field w-44"
                value={category}
                onChange={(e) => { setCategory(e.target.value); load(search, difficulty, e.target.value); }}
              >
                <option value="all">All Categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          )}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : displayed.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={tab === 'enrolled' ? 'No enrolled courses yet' : 'No courses found'}
            description={tab === 'enrolled' ? 'Browse the full catalog or visit Learning Paths to enroll.' : 'Try changing your search or filters.'}
            action={tab === 'enrolled' ? <button onClick={() => setTab('catalog')} className="btn-primary">Browse Catalog</button> : null}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {displayed.map((c) => (
              <CourseCard key={c.id} course={c} onEnroll={handleEnroll} enrolling={enrollingId === c.id} />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
