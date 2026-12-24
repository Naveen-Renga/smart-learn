import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Code2, ExternalLink, Lightbulb, PenTool, ClipboardCheck } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import ProgressBar from '../../components/common/ProgressBar';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { courseService } from '../../services/courseService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function LessonPlayerPage() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const openedAtRef = useRef(Date.now());

  const load = () => {
    setLoading(true);
    Promise.all([
      courseService.getCourse(courseId),
      courseService.startLesson(lessonId).catch(() => null),
    ])
      .then(([cData]) => {
        setCourse(cData);
        openedAtRef.current = Date.now();
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [courseId, lessonId]);

  const lessons = course?.lessons || [];
  const currentIndex = lessons.findIndex((l) => l.id === lessonId);
  const lesson = lessons[currentIndex];
  const nextLesson = currentIndex >= 0 ? lessons[currentIndex + 1] : null;
  const prevLesson = currentIndex > 0 ? lessons[currentIndex - 1] : null;
  const isCompleted = lesson?.status === 'completed';

  const handleComplete = async () => {
    setCompleting(true);
    try {
      const elapsedMinutes = Math.max(1, Math.round((Date.now() - openedAtRef.current) / 60000));
      const res = await courseService.completeLesson(lessonId, elapsedMinutes);
      showToast(
        res.course_completed
          ? 'All lessons completed! Take the skill assessment to verify mastery.'
          : 'Lesson marked as completed!'
      );
      if (nextLesson) {
        navigate(`/courses/${courseId}/lessons/${nextLesson.id}`);
      } else {
        load();
      }
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setCompleting(false);
    }
  };

  return (
    <DashboardLayout title={lesson?.title || 'Lesson'} subtitle={course?.title}>
      {loading || !course || !lesson ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <Link to={`/courses/${courseId}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to {course.title}
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Sidebar Lesson List */}
            <aside className="lg:col-span-4 order-2 lg:order-1">
              <div className="card p-5 space-y-4 sticky top-24">
                <ProgressBar value={course.progress_percent} label="Course Progress" />
                <div className="space-y-1.5">
                  {lessons.map((l, idx) => {
                    const active = l.id === lessonId;
                    const done = l.status === 'completed';
                    return (
                      <Link
                        key={l.id}
                        to={`/courses/${courseId}/lessons/${l.id}`}
                        className={`flex items-center gap-3 p-3 rounded-xl text-xs font-medium transition-all ${
                          active
                            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${done ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-800'}`}>
                          {done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                        </div>
                        <span className="truncate flex-1">{l.title}</span>
                      </Link>
                    );
                  })}
                </div>
                {course.skill?.assessment_id && (
                  <Link to={`/assessments/${course.skill.assessment_id}`} className="btn-secondary w-full py-2 text-xs">
                    <ClipboardCheck className="w-3.5 h-3.5" /> Take {course.skill.name} Assessment
                  </Link>
                )}
              </div>
            </aside>

            {/* Main Lesson Content */}
            <div className="lg:col-span-8 order-1 lg:order-2 space-y-6">
              <div className="card p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    Lesson {currentIndex + 1} of {lessons.length} • {lesson.duration_minutes} mins
                  </span>
                  {isCompleted && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" /> Completed
                    </span>
                  )}
                </div>

                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">{lesson.title}</h1>

                <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {lesson.content}
                </div>

                {lesson.code_example && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Code2 className="w-4 h-4 text-indigo-500" /> Code Example
                    </h3>
                    <pre className="rounded-xl bg-slate-900 text-slate-100 p-4 overflow-x-auto text-xs leading-relaxed font-mono border border-slate-800">
                      <code>{lesson.code_example}</code>
                    </pre>
                  </div>
                )}

                {lesson.key_concepts?.length > 0 && (
                  <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/60 p-5 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4" /> Key Concepts
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
                      {lesson.key_concepts.map((c, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-indigo-500 font-bold">•</span> {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {lesson.practice_task && (
                  <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/60 p-5 space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <PenTool className="w-4 h-4" /> Practice Task
                    </h3>
                    <p className="text-sm text-slate-700 dark:text-slate-200">{lesson.practice_task}</p>
                  </div>
                )}

                {lesson.resources?.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Related Resources</h3>
                    <div className="flex flex-wrap gap-2">
                      {lesson.resources.map((r, i) => (
                        <a
                          key={i}
                          href={r.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                        >
                          {r.title} <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  {prevLesson ? (
                    <Link to={`/courses/${courseId}/lessons/${prevLesson.id}`} className="btn-secondary">
                      <ArrowLeft className="w-4 h-4" /> Previous Lesson
                    </Link>
                  ) : <span />}

                  <div className="flex items-center gap-3">
                    <button onClick={handleComplete} disabled={completing} className="btn-primary">
                      <CheckCircle2 className="w-4 h-4" />
                      {completing ? 'Saving...' : isCompleted ? (nextLesson ? 'Next Lesson' : 'Completed') : nextLesson ? 'Mark Complete & Next' : 'Mark Lesson Completed'}
                    </button>
                    {!isCompleted && nextLesson && (
                      <Link to={`/courses/${courseId}/lessons/${nextLesson.id}`} className="btn-secondary">
                        Skip <ArrowRight className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
