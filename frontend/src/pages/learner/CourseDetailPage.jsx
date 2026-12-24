import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CheckCircle2, Clock, User, PlayCircle, ClipboardCheck } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import ProgressBar from '../../components/common/ProgressBar';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { courseService } from '../../services/courseService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function CourseDetailPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  const load = () => {
    setLoading(true);
    courseService
      .getCourse(courseId)
      .then(setCourse)
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [courseId]);

  const handleEnrollAndStart = async () => {
    setEnrolling(true);
    try {
      await courseService.enroll(courseId);
      showToast('Enrolled in course!');
      const firstLesson = course.lessons?.[0];
      if (firstLesson) {
        navigate(`/courses/${courseId}/lessons/${firstLesson.id}`);
      } else {
        load();
      }
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <DashboardLayout title={course?.title || 'Course Details'} subtitle={course?.skill?.name ? `Skill: ${course.skill.name}` : ''}>
      {loading || !course ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <Link to="/courses" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Courses
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-6">
              <div className="card p-6 sm:p-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={course.difficulty} />
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {course.category}
                  </span>
                  {course.skill?.name && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
                      Related Skill: {course.skill.name}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">{course.title}</h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{course.description}</p>
                <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-500 dark:text-slate-400 pt-2">
                  <span className="inline-flex items-center gap-1.5"><User className="w-4 h-4" /> {course.instructor}</span>
                  <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4" /> {course.duration_hours} hours</span>
                  <span className="inline-flex items-center gap-1.5"><BookOpen className="w-4 h-4" /> {course.lesson_count} lessons</span>
                </div>
              </div>

              {course.objectives?.length > 0 && (
                <div className="card p-6 space-y-3">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">Learning Objectives</h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {course.objectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="card p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Course Curriculum</h2>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {course.lessons?.map((l, idx) => {
                    const done = l.status === 'completed';
                    return (
                      <Link
                        key={l.id}
                        to={`/courses/${courseId}/lessons/${l.id}`}
                        className="flex items-center justify-between gap-4 py-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 px-3 -mx-3 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${done ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400'}`}>
                            {done ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{l.title}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{l.duration_minutes} mins</p>
                          </div>
                        </div>
                        <span className={`text-xs font-semibold shrink-0 ${done ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                          {done ? 'Completed' : 'Open Lesson →'}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sidebar Card */}
            <div className="lg:col-span-4 space-y-4">
              <div className="card p-6 space-y-4 sticky top-24">
                <ProgressBar value={course.progress_percent} label={`${course.completed_lessons} of ${course.lesson_count} lessons done`} />
                {course.is_enrolled ? (
                  <Link
                    to={`/courses/${courseId}/lessons/${course.lessons?.find((l) => l.status !== 'completed')?.id || course.lessons?.[0]?.id}`}
                    className="btn-primary w-full py-3"
                  >
                    <PlayCircle className="w-4 h-4" />
                    {course.progress_percent === 100 ? 'Review Lessons' : 'Continue Learning'}
                  </Link>
                ) : (
                  <button onClick={handleEnrollAndStart} disabled={enrolling} className="btn-primary w-full py-3">
                    <PlayCircle className="w-4 h-4" />
                    {enrolling ? 'Enrolling...' : 'Enroll & Start Learning'}
                  </button>
                )}

                {course.skill?.assessment_id && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Ready to verify <strong>{course.skill.name}</strong>? Passing the assessment (70%+) updates your official skill-gap progress.
                    </p>
                    <Link to={`/assessments/${course.skill.assessment_id}`} className="btn-secondary w-full py-2.5">
                      <ClipboardCheck className="w-4 h-4" /> Take Skill Assessment
                    </Link>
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
