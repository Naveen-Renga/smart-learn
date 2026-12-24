import React, { useEffect, useState } from 'react';
import { Download, Printer, FileBarChart2, Calendar } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import ProgressBar from '../../components/common/ProgressBar';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { reportService } from '../../services/reportService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

const TABS = [
  { id: 'skill-gap', label: 'Skill Gap Report' },
  { id: 'completed-skills', label: 'Completed Skills' },
  { id: 'activity', label: 'Learning Activity' },
  { id: 'overall-progress', label: 'Overall Progress' },
];

export default function ReportsPage({ adminLearnerId = null }) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('skill-gap');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const buildParams = () => {
    const p = {};
    if (startDate) p.start_date = startDate;
    if (endDate) p.end_date = endDate;
    if (adminLearnerId) p.learner_id = adminLearnerId;
    return p;
  };

  const load = () => {
    setLoading(true);
    reportService
      .getReport(activeTab, buildParams())
      .then(setReport)
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [activeTab, startDate, endDate, adminLearnerId]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await reportService.downloadPdf(activeTab, buildParams());
      showToast('PDF report downloaded!');
    } catch (err) {
      showToast(getApiError(err, 'PDF export failed.'), 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <DashboardLayout
      title="Reports & Exports"
      subtitle="Generate printable and downloadable PDF reports backed by real stored data"
    >
      <div className="space-y-6">
        {/* Controls */}
        <div className="card p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 no-print">
          <div className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
                  activeTab === t.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="w-3.5 h-3.5" />
              <input type="date" className="input-field py-1.5 px-2.5 text-xs w-36" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <span>to</span>
              <input type="date" className="input-field py-1.5 px-2.5 text-xs w-36" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            <button onClick={() => window.print()} className="btn-secondary py-2 text-xs">
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button onClick={handleDownloadPdf} disabled={downloading} className="btn-primary py-2 text-xs">
              <Download className="w-3.5 h-3.5" /> {downloading ? 'Generating...' : 'Download PDF'}
            </button>
          </div>
        </div>

        {/* Report Body */}
        {loading || !report ? (
          <LoadingSpinner />
        ) : (
          <div className="card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <FileBarChart2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">{report.title}</h2>
                  <p className="text-xs text-slate-500">
                    {report.learner?.full_name} ({report.learner?.email}) • Generated {report.generated_at}
                  </p>
                </div>
              </div>
              {report.target_role && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 self-start">
                  Target: {report.target_role.name}
                </span>
              )}
            </div>

            {activeTab === 'skill-gap' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    ['Completion', `${report.completion_percentage}%`],
                    ['Required Skills', report.summary.total_required],
                    ['Completed', report.summary.completed_count],
                    ['Missing', report.summary.missing_count],
                  ].map(([k, v]) => (
                    <div key={k} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-xs text-slate-500">{k}</p>
                      <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{v}</p>
                    </div>
                  ))}
                </div>
                <ProgressBar value={report.completion_percentage} label="Verified Role Completion" />
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Skill</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Verification</th>
                        <th className="px-4 py-3">Best Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {report.required_skills.map((s) => (
                        <tr key={s.skill_id}>
                          <td className="px-4 py-3 font-semibold">{s.name}</td>
                          <td className="px-4 py-3 text-xs text-slate-500">{s.category}</td>
                          <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                          <td className="px-4 py-3"><StatusBadge status={s.verification_status} /></td>
                          <td className="px-4 py-3 text-xs font-semibold">{s.best_score != null ? `${s.best_score}%` : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'completed-skills' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    ['Total Completed', report.summary.total_completed],
                    ['Assessment Verified', report.summary.assessment_verified],
                    ['Trainer Verified', report.summary.trainer_verified],
                    ['Average Score', `${report.summary.average_score}%`],
                  ].map(([k, v]) => (
                    <div key={k} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-xs text-slate-500">{k}</p>
                      <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{v}</p>
                    </div>
                  ))}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Skill</th>
                        <th className="px-4 py-3">Proficiency</th>
                        <th className="px-4 py-3">Score</th>
                        <th className="px-4 py-3">Verification</th>
                        <th className="px-4 py-3">Completed Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {report.completed_skills.length === 0 ? (
                        <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No verified completed skills in this range yet.</td></tr>
                      ) : (
                        report.completed_skills.map((s) => (
                          <tr key={s.skill_id}>
                            <td className="px-4 py-3 font-semibold">{s.skill_name}</td>
                            <td className="px-4 py-3"><StatusBadge status={s.proficiency || 'Beginner'} /></td>
                            <td className="px-4 py-3 font-bold">{s.best_score != null ? `${s.best_score}%` : '—'}</td>
                            <td className="px-4 py-3"><StatusBadge status={s.verification_status} /></td>
                            <td className="px-4 py-3 text-xs text-slate-500">{(s.completed_at || '').slice(0, 10) || '—'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'activity' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    ['Courses Accessed', report.summary.courses_accessed],
                    ['Lessons Completed', report.summary.lessons_completed],
                    ['Recorded Time', `${report.summary.recorded_minutes} min`],
                    ['Assessment Attempts', report.summary.assessment_attempts],
                  ].map(([k, v]) => (
                    <div key={k} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-xs text-slate-500">{k}</p>
                      <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{v}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-bold mb-3">Courses Accessed</h3>
                    <div className="space-y-2">
                      {report.courses_accessed.length === 0 ? (
                        <p className="text-xs text-slate-400">No courses accessed in this date range.</p>
                      ) : (
                        report.courses_accessed.map((c, i) => (
                          <div key={i} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                            <span className="font-semibold">{c.course_title}</span>
                            <span className="text-indigo-600 font-bold">{c.progress_percent}%</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold mb-3">Recent Activity Events</h3>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {report.recent_activities.length === 0 ? (
                        <p className="text-xs text-slate-400">No recorded events.</p>
                      ) : (
                        report.recent_activities.map((a) => (
                          <div key={a.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs flex justify-between gap-2">
                            <div>
                              <p className="font-semibold">{a.title}</p>
                              <p className="text-slate-500">{a.description}</p>
                            </div>
                            <span className="text-slate-400 shrink-0">{(a.created_at || '').slice(0, 10)}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'overall-progress' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    ['Initial Progress', `${report.initial_progress}%`],
                    ['Current Progress', `${report.current_progress}%`],
                    ['Completed / Remaining', `${report.summary.completed_skills} / ${report.summary.remaining_skills}`],
                    ['Avg Assessment', `${report.summary.average_assessment_score}%`],
                  ].map(([k, v]) => (
                    <div key={k} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-xs text-slate-500">{k}</p>
                      <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{v}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-bold">Progress Over Time</h3>
                  {report.timeline.map((t, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs">
                      <span className="text-slate-500 w-24 shrink-0">{t.date}</span>
                      <span className="font-medium flex-1">{t.event}</span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">{t.progress_percent}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
