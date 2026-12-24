import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import ConfirmModal from '../../components/common/ConfirmModal';
import { LoadingSpinner } from '../../components/common/LoadingSkeleton';
import { learnerService } from '../../services/learnerService';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { getApiError } from '../../services/api';

const EMPTY_FORM = { name: '', category: 'Software Engineering', description: '', avg_salary_range: '', required_skill_ids: [] };

export default function AdminRolesPage() {
  const { showToast } = useToast();
  const [roles, setRoles] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = () => {
    setLoading(true);
    Promise.all([learnerService.getRoles(), learnerService.getAllSkills()])
      .then(([r, s]) => {
        setRoles(r);
        setSkills(s.skills || []);
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (role) => {
    setEditing(role);
    setForm({
      name: role.name,
      category: role.category || '',
      description: role.description || '',
      avg_salary_range: role.avg_salary_range || '',
      required_skill_ids: role.required_skill_ids || [],
    });
    setModalOpen(true);
  };

  const toggleSkill = (sid) => {
    setForm((prev) => ({
      ...prev,
      required_skill_ids: prev.required_skill_ids.includes(sid)
        ? prev.required_skill_ids.filter((id) => id !== sid)
        : [...prev.required_skill_ids, sid],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await adminService.updateRole(editing.id, form);
        showToast('Career role updated.');
      } else {
        await adminService.createRole(form);
        showToast('Career role created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminService.deleteRole(deleteTarget.id);
      showToast('Career role deleted.', 'info');
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Career Role Management" subtitle="Manage target job roles and their required skill mappings">
      <div className="space-y-5">
        <div className="flex justify-end">
          <button onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Career Role
          </button>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {roles.map((r) => (
              <div key={r.id} className="card p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                    {r.category}
                  </span>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteTarget(r)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="text-base font-bold">{r.name}</h3>
                <p className="text-xs text-slate-500 line-clamp-2 flex-1">{r.description}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {r.required_skills?.map((s) => (
                    <span key={s.id} className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">{s.name}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="card w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing ? 'Edit Career Role' : 'Create Career Role'}</h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Role Name</label>
                  <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <input className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea rows={2} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">Required Skills ({form.required_skill_ids.length} selected)</label>
                <div className="max-h-56 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                  {skills.map((s) => {
                    const checked = form.required_skill_ids.includes(s.id);
                    return (
                      <label key={s.id} className={`flex items-center gap-2 text-xs p-2 rounded-lg cursor-pointer ${checked ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold' : 'hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                        <input type="checkbox" checked={checked} onChange={() => toggleSkill(s.id)} className="rounded" />
                        <span className="truncate">{s.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">Save Role</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete career role?"
        message={`Delete "${deleteTarget?.name}"? Affected learners will need to select a new target role.`}
        confirmLabel="Delete"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
