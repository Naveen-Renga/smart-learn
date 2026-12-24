import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle, RotateCcw, Send, Award } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import ProgressBar from '../../components/common/ProgressBar';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { assessmentService } from '../../services/assessmentService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function AssessmentTakePage() {
  const { assessmentId } = useParams();
  const { showToast } = useToast();
  const [assessment, setAssessment] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    setResult(null);
    setAnswers({});
    assessmentService
      .getAssessment(assessmentId)
      .then(setAssessment)
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [assessmentId]);

  const handleSubmit = async () => {
    const unanswered = assessment.questions.filter((q) => answers[q.id] === undefined).length;
    if (unanswered > 0) {
      showToast(`Please answer all remaining ${unanswered} question(s) before submitting.`, 'error');
      return;
    }
    setSubmitting(true);
    try {
      const graded = await assessmentService.submitAssessment(assessmentId, answers);
      setResult(graded);
      showToast(graded.passed ? `Passed with ${graded.score}%! Skill verified.` : `Scored ${graded.score}%. Review feedback and retry.`, graded.passed ? 'success' : 'info');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title={assessment?.title || 'Skill Assessment'}
      subtitle={assessment ? `Passing score: ${assessment.passing_score}% • Answers are graded securely on the backend` : ''}
    >
      {loading || !assessment ? (
        <LoadingSpinner />
      ) : (
        <div className="max-w-3xl mx-auto space-y-6">
          <Link to="/assessments" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Assessments
          </Link>

          {/* Results Summary View */}
          {result && (
            <div className="space-y-6">
              <div className={`card p-7 text-center border-2 ${result.passed ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20' : 'border-rose-400 bg-rose-50/40 dark:bg-rose-950/20'}`}>
                <div className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4 ${result.passed ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300' : 'bg-rose-100 text-rose-600 dark:bg-rose-900/60 dark:text-rose-300'}`}>
                  {result.passed ? <Award className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
                </div>
                <p className={`text-xs font-bold uppercase tracking-wider ${result.passed ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                  {result.passed ? 'Skill Verified — Completed!' : 'Below Passing Threshold'}
                </p>
                <h2 className="text-4xl font-black text-slate-900 dark:text-white mt-2">{result.score}%</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  {result.correct_count} of {result.total_questions} correct (Passing score: {result.passing_score}%)
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 max-w-xl mx-auto">{result.feedback}</p>

                {result.updated_skill_gap?.total_required > 0 && (
                  <div className="max-w-sm mx-auto mt-5">
                    <ProgressBar
                      value={result.updated_skill_gap.completion_percentage}
                      label={`Updated Role Progress (${result.updated_skill_gap.completed_count}/${result.updated_skill_gap.total_required})`}
                      color={result.passed ? 'emerald' : 'amber'}
                    />
                  </div>
                )}

                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button onClick={load} className="btn-secondary">
                    <RotateCcw className="w-4 h-4" /> Retake Assessment
                  </button>
                  <Link to="/skill-gap" className="btn-primary">View Updated Skill Gap</Link>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Detailed Answer Review</h3>
                {result.results.map((r, idx) => (
                  <div key={r.question_id} className={`card p-5 border-l-4 ${r.is_correct ? 'border-l-emerald-500' : 'border-l-rose-500'}`}>
                    <div className="flex items-start gap-2.5">
                      {r.is_correct ? <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" /> : <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />}
                      <div className="space-y-2 flex-1">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{idx + 1}. {r.prompt}</p>
                        <div className="space-y-1.5 text-xs">
                          {r.options.map((opt, oi) => {
                            const isCorrect = oi === r.correct_index;
                            const isSelected = oi === r.selected_index;
                            let cls = 'bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300';
                            if (isCorrect) cls = 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800 font-semibold';
                            else if (isSelected && !isCorrect) cls = 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-800';
                            return (
                              <div key={oi} className={`px-3 py-2 rounded-lg ${cls}`}>
                                {opt} {isCorrect ? '✓ (Correct)' : isSelected ? '✗ (Your choice)' : ''}
                              </div>
                            );
                          })}
                        </div>
                        {r.explanation && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 italic pt-1">
                            Explanation: {r.explanation}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quiz Questions View */}
          {!result && (
            <div className="space-y-5">
              <div className="card p-5">
                <p className="text-sm text-slate-600 dark:text-slate-300">{assessment.description}</p>
                <div className="mt-3">
                  <ProgressBar
                    value={(Object.keys(answers).length / Math.max(1, assessment.questions.length)) * 100}
                    label={`Answered ${Object.keys(answers).length} of ${assessment.questions.length}`}
                  />
                </div>
              </div>

              {assessment.questions.map((q, idx) => (
                <div key={q.id} className="card p-6 space-y-4">
                  <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {idx + 1}. {q.prompt}
                  </p>
                  <div className="space-y-2.5">
                    {q.options.map((opt, oi) => {
                      const selected = answers[q.id] === oi;
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                          className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all flex items-center gap-3 ${
                            selected
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-100 font-semibold'
                              : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${selected ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300 dark:border-slate-600'}`}>
                            {selected && <span className="w-2 h-2 rounded-full bg-white" />}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="flex justify-end">
                <button onClick={handleSubmit} disabled={submitting} className="btn-primary px-7 py-3 text-base">
                  <Send className="w-4 h-4" />
                  {submitting ? 'Grading...' : 'Submit Assessment'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
