import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, BookOpen, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmModal from '../../components/common/ConfirmModal';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { courseService } from '../../services/courseService';
import { learnerService } from '../../services/learnerService';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

const EMPTY_COURSE = {
  title: '',
  description: '',
  skill_id: '',
  category: 'Programming',
  difficulty: 'Beginner',
  duration_hours: 6,
  instructor: 'SmartLearn Trainer',
  objectives: '',
  thumbnail_color: 'indigo',
};

const EMPTY_LESSON = { title: '', duration_minutes: 20, content: '', code_example: '', key_concepts: '', practice_task: '' };

export default function AdminCoursesPage() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_COURSE);
  const [lessonCourse, setLessonCourse] = useState(null);
  const [lessonForm, setLessonForm] = useState(EMPTY_LESSON);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = () => {
    setLoading(true);
    Promise.all([courseService.listCourses(), learnerService.getAllSkills()])
      .then(([c, s]) => {
        setCourses(c.courses || []);
        setSkills(s.skills || []);
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_COURSE, skill_id: skills[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      title: c.title,
      description: c.description || '',
      skill_id: c.skill_id,
      category: c.category || '',
      difficulty: c.difficulty || 'Beginner',
      duration_hours: c.duration_hours || 6,
      instructor: c.instructor || '',
      objectives: (c.objectives || []).join('\n'),
      thumbnail_color: c.thumbnail_color || 'indigo',
    });
    setModalOpen(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await adminService.updateCourse(editing.id, form);
        showToast('Course updated.');
      } else {
        await adminService.createCourse(form);
        showToast('Course created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    try {
      await adminService.addLesson(lessonCourse.id, lessonForm);
      showToast('Lesson added to course!');
      setLessonCourse(null);
      setLessonForm(EMPTY_LESSON);
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminService.deleteCourse(deleteTarget.id);
      showToast('Course deleted.', 'info');
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Course & Lesson Management" subtitle="Create, edit, delete courses and append new learning modules">
      <div className="space-y-5">
        <div className="flex justify-end">
          <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Course</button>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Course Title</th>
                    <th className="px-5 py-3">Skill</th>
                    <th className="px-5 py-3">Level</th>
                    <th className="px-5 py-3">Lessons</th>
                    <th className="px-5 py-3">Duration</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {courses.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5 font-semibold">{c.title}</td>
                      <td className="px-5 py-3.5 text-xs">{c.skill_name}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={c.difficulty} /></td>
                      <td className="px-5 py-3.5 text-xs">{c.lesson_count}</td>
                      <td className="px-5 py-3.5 text-xs">{c.duration_hours}h</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button onClick={() => setLessonCourse(c)} className="btn-secondary py-1 px-2.5 text-xs">
                            <BookOpen className="w-3.5 h-3.5" /> + Lesson
                          </button>
                          <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleteTarget(c)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Course Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveCourse} className="card w-full max-w-xl max-h-[88vh] flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing ? 'Edit Course' : 'Create Course'}</h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Course Title</label>
                <input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea rows={2} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Related Skill</label>
                  <select className="input-field" value={form.skill_id} onChange={(e) => setForm({ ...form, skill_id: e.target.value })} required>
                    {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Difficulty</label>
                  <select className="input-field" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <input className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Duration (hrs)</label>
                  <input type="number" min="1" className="input-field" value={form.duration_hours} onChange={(e) => setForm({ ...form, duration_hours: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Instructor</label>
                  <input className="input-field" value={form.instructor} onChange={(e) => setForm({ ...form, instructor: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Objectives (one per line)</label>
                <textarea rows={3} className="input-field" value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} />
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">Save Course</button>
            </div>
          </form>
        </div>
      )}

      {/* Add Lesson Modal */}
      {lessonCourse && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAddLesson} className="card w-full max-w-xl max-h-[88vh] flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold">Add Lesson — {lessonCourse.title}</h2>
              <button type="button" onClick={() => setLessonCourse(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1">Lesson Title</label>
                  <input className="input-field" value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Duration (min)</label>
                  <input type="number" min="1" className="input-field" value={lessonForm.duration_minutes} onChange={(e) => setLessonForm({ ...lessonForm, duration_minutes: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Content</label>
                <textarea rows={4} className="input-field" value={lessonForm.content} onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })} required />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Code Example (optional)</label>
                <textarea rows={3} className="input-field font-mono text-xs" value={lessonForm.code_example} onChange={(e) => setLessonForm({ ...lessonForm, code_example: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Practice Task</label>
                <input className="input-field" value={lessonForm.practice_task} onChange={(e) => setLessonForm({ ...lessonForm, practice_task: e.target.value })} />
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setLessonCourse(null)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">Add Lesson</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete course?"
        message={`Delete "${deleteTarget?.title}" and its associated lessons?`}
        confirmLabel="Delete"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
