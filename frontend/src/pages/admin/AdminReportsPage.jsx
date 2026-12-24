import React, { useEffect, useState } from 'react';
import ReportsPage from '../learner/ReportsPage';
import { adminService } from '../../services/adminService';
import DashboardLayout from '../../components/layout/DashboardLayout';

export default function AdminReportsPage() {
  const [learners, setLearners] = useState([]);
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    adminService.listLearners().then((list) => {
      setLearners(list);
      if (list.length > 0) setSelectedId(list[0].id);
    }).catch(() => {});
  }, []);

  if (!selectedId) {
    return (
      <DashboardLayout title="Admin Reports" subtitle="Inspect and export reports for registered learners">
        <div className="card p-10 text-center text-sm text-slate-500">
          No registered learners yet. Once a learner registers, their four reports will appear here for review and PDF export.
        </div>
      </DashboardLayout>
    );
  }

  return (
    <div className="space-y-4">
      <div className="fixed bottom-5 left-5 lg:left-[17.5rem] z-40 card p-2.5 shadow-lg flex items-center gap-2 no-print">
        <span className="text-xs font-semibold text-slate-500 pl-1">Learner:</span>
        <select
          className="input-field py-1.5 text-xs w-52"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          {learners.map((l) => (
            <option key={l.id} value={l.id}>{l.full_name} ({l.email})</option>
          ))}
        </select>
      </div>
      <ReportsPage adminLearnerId={selectedId} />
    </div>
  );
}
