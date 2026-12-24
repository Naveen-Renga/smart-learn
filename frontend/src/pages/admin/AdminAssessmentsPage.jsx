import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function AdminAssessmentsPage() {
  const { showToast } = useToast();
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [qForm, setQForm] = useState({
    prompt: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correct_index: 0,
    explanation: '',
  });

  const load = () => {
    setLoading(true);
    adminService
      .listAssessments()
      .then((list) => {
        setAssessments(list);
        if (selected) {
          const updated = list.find((a) => a.id === selected.id);
          setSelected(updated || null);
        }
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    const options = [qForm.opt0, qForm.opt1, qForm.opt2, qForm.opt3].map((s) => s.trim()).filter(Boolean);
    if (options.length < 2) {
      showToast('Enter at least 2 options.', 'error');
      return;
    }
    try {
      await adminService.addQuestion(selected.id, {
        prompt: qForm.prompt,
        options,
        correct_index: Number(qForm.correct_index),
        explanation: qForm.explanation,
      });
      setQForm({ prompt: '', opt0: '', opt1: '', opt2: '', opt3: '', correct_index: 0, explanation: '' });
      showToast('Question added!');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleDeleteQuestion = async (qid) => {
    try {
      await adminService.deleteQuestion(selected.id, qid);
      showToast('Question removed.', 'info');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Assessment Management" subtitle="Inspect assessments, add technical MCQs, and maintain passing thresholds">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {assessments.map((a) => (
            <div key={a.id} className="card p-5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                  Pass: {a.passing_score}%
                </span>
                <span className="text-xs font-medium text-slate-500">{a.question_count} questions</span>
              </div>
              <h3 className="text-base font-bold">{a.skill_name}</h3>
              <p className="text-xs text-slate-500 flex-1">{a.title}</p>
              <button onClick={() => setSelected(a)} className="btn-secondary mt-3 py-2 text-xs">
                Manage Questions
              </button>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">{selected.skill_name} — Questions ({selected.questions?.length || 0})</h2>
                <p className="text-xs text-slate-500">Passing score: {selected.passing_score}%</p>
              </div>
              <button onClick={() => setSelected(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              <div className="space-y-2.5">
                {selected.questions?.map((q, idx) => (
                  <div key={q.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
                    <div className="text-xs space-y-1 flex-1">
                      <p className="font-bold text-slate-900 dark:text-white">{idx + 1}. {q.prompt}</p>
                      <p className="text-emerald-600 dark:text-emerald-400">Correct: {q.options?.[q.correct_index]}</p>
                    </div>
                    <button onClick={() => handleDeleteQuestion(q.id)} className="p-1.5 text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddQuestion} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-1.5"><Plus className="w-4 h-4 text-indigo-600" /> Add New Question</h3>
                <input className="input-field" placeholder="Question prompt" value={qForm.prompt} onChange={(e) => setQForm({ ...qForm, prompt: e.target.value })} required />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input className="input-field" placeholder="Option 1" value={qForm.opt0} onChange={(e) => setQForm({ ...qForm, opt0: e.target.value })} required />
                  <input className="input-field" placeholder="Option 2" value={qForm.opt1} onChange={(e) => setQForm({ ...qForm, opt1: e.target.value })} required />
                  <input className="input-field" placeholder="Option 3" value={qForm.opt2} onChange={(e) => setQForm({ ...qForm, opt2: e.target.value })} />
                  <input className="input-field" placeholder="Option 4" value={qForm.opt3} onChange={(e) => setQForm({ ...qForm, opt3: e.target.value })} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select className="input-field" value={qForm.correct_index} onChange={(e) => setQForm({ ...qForm, correct_index: Number(e.target.value) })}>
                    <option value={0}>Correct: Option 1</option>
                    <option value={1}>Correct: Option 2</option>
                    <option value={2}>Correct: Option 3</option>
                    <option value={3}>Correct: Option 4</option>
                  </select>
                  <input className="input-field sm:col-span-2" placeholder="Explanation shown after submission" value={qForm.explanation} onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })} />
                </div>
                <button type="submit" className="btn-primary py-2 text-xs">Add Question</button>
              </form>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
