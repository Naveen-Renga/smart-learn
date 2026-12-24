import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Search } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import ConfirmModal from '../../components/common/ConfirmModal';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { learnerService } from '../../services/learnerService';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

export default function AdminSkillsPage() {
  const { showToast } = useToast();
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', category: 'Programming', description: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = (q = search) => {
    setLoading(true);
    learnerService
      .getAllSkills(q ? { search: q } : {})
      .then((d) => setSkills(d.skills || []))
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await adminService.createSkill(form);
      setForm({ name: '', category: 'Programming', description: '' });
      showToast('Skill created!');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminService.deleteSkill(deleteTarget.id);
      showToast('Skill deleted.', 'info');
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Skill Catalog Management" subtitle="Add and organize canonical skills used across career roles and courses">
      <div className="space-y-6">
        <form onSubmit={handleAdd} className="card p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold mb-1">Skill Name</label>
            <input className="input-field" placeholder="e.g., GraphQL" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold mb-1">Category</label>
            <input className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold mb-1">Description</label>
            <input className="input-field" placeholder="Short skill description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <button type="submit" className="btn-primary w-full py-2.5"><Plus className="w-4 h-4" /> Add Skill</button>
          </div>
        </form>

        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input-field pl-9" placeholder="Filter skills..." value={search} onChange={(e) => { setSearch(e.target.value); load(e.target.value); }} />
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Skill Name</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Identifier (Slug)</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {skills.map((s) => (
                    <tr key={s.id}>
                      <td className="px-5 py-3 font-semibold">{s.name}</td>
                      <td className="px-5 py-3 text-xs text-slate-500">{s.category}</td>
                      <td className="px-5 py-3 text-xs font-mono text-slate-400">{s.slug}</td>
                      <td className="px-5 py-3 text-right">
                        <button onClick={() => setDeleteTarget(s)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete skill?"
        message={`Delete "${deleteTarget?.name}" from the catalog? It will be removed from required role skill lists.`}
        confirmLabel="Delete"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
