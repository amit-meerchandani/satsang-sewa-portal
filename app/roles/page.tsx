'use client';

import { useEffect, useState } from 'react';
import { ALL_PERMISSIONS, PermissionDef } from '@/lib/permissions';
import { Lock, Pencil, Plus, ShieldCheck, Trash2, X } from 'lucide-react';

interface RoleRecord {
  id: number;
  name: string;
  description: string | null;
  dataScope: 'ALL' | 'ASSIGNED_AREA';
  permissions: string[];
  isSystem: boolean;
  _count: { users: number };
}

const GROUPS: PermissionDef['group'][] = [
  'Bal Satsang & Bal Pathi',
  'SK / SR / Parhi / Ground Pathi',
  'Administration',
];

export default function RolesPage() {
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [dataScope, setDataScope] = useState<'ALL' | 'ASSIGNED_AREA'>('ASSIGNED_AREA');
  const [permissions, setPermissions] = useState<string[]>([]);

  const loadRoles = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/roles', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load roles');
      setRoles(data.roles || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const openCreateModal = () => {
    setEditingRole(null);
    setName('');
    setDescription('');
    setDataScope('ASSIGNED_AREA');
    setPermissions([]);
    setModalOpen(true);
  };

  const openEditModal = (role: RoleRecord) => {
    setEditingRole(role);
    setName(role.name);
    setDescription(role.description || '');
    setDataScope(role.dataScope);
    setPermissions(role.permissions || []);
    setModalOpen(true);
  };

  const togglePermission = (key: string) => {
    setPermissions((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  const toggleGroup = (group: PermissionDef['group']) => {
    const keys = ALL_PERMISSIONS.filter((p) => p.group === group).map((p) => p.key);
    const allSelected = keys.every((k) => permissions.includes(k));
    if (allSelected) {
      setPermissions((prev) => prev.filter((p) => !keys.includes(p)));
    } else {
      setPermissions((prev) => Array.from(new Set([...prev, ...keys])));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = editingRole ? `/api/roles/${editingRole.id}` : '/api/roles';
      const method = editingRole ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, dataScope, permissions }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save role');

      setModalOpen(false);
      await loadRoles();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save role');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (role: RoleRecord) => {
    if (!confirm(`Delete role "${role.name}"?`)) return;
    setError('');
    try {
      const res = await fetch(`/api/roles/${role.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete role');
      await loadRoles();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete role');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1F2937] flex items-center gap-2">
            <ShieldCheck className="text-[#7A1315]" size={22} />
            Roles &amp; Rights
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Create custom roles with any combination of module permissions and area-wise data scope.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#7A1315] hover:bg-[#5E0E10] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <Plus size={15} />
          Create New Role
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      {/* Roles Table */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#374151] font-semibold">
                <th className="py-3 px-4">Role Name</th>
                <th className="py-3 px-4">Data Scope</th>
                <th className="py-3 px-4">Permissions</th>
                <th className="py-3 px-4">Users</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#6B7280]">
                    Loading roles...
                  </td>
                </tr>
              ) : roles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#6B7280]">
                    No roles found. Click &ldquo;Create New Role&rdquo; to add one.
                  </td>
                </tr>
              ) : (
                roles.map((role) => (
                  <tr key={role.id} className="hover:bg-[#F9FAFB]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#111827]">{role.name}</span>
                        {role.isSystem && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#F8EBEB] text-[#7A1315] border border-[#7A1315]/20">
                            <Lock size={10} />
                            System
                          </span>
                        )}
                      </div>
                      {role.description && (
                        <p className="text-[11px] text-[#6B7280] mt-0.5">{role.description}</p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${
                          role.dataScope === 'ALL'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {role.dataScope === 'ALL' ? 'All Data' : 'Assigned Area Only'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#4B5563]">
                      {role.isSystem
                        ? 'All Rights (Locked)'
                        : `${role.permissions.length} permission(s)`}
                    </td>
                    <td className="py-3 px-4 text-[#4B5563]">{role._count.users}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(role)}
                          disabled={role.isSystem}
                          className="p-1.5 rounded text-[#374151] hover:bg-[#F3F4F6] disabled:opacity-40 disabled:cursor-not-allowed"
                          title={role.isSystem ? 'Locked system role' : 'Edit role'}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(role)}
                          disabled={role.isSystem || role._count.users > 0}
                          className="p-1.5 rounded text-rose-600 hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed"
                          title={
                            role.isSystem
                              ? 'Locked system role'
                              : role._count.users > 0
                              ? 'Reassign users before deleting'
                              : 'Delete role'
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Role Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-lg border border-[#D1D5DB] shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827]">
                {editingRole ? `Edit Role: ${editingRole.name}` : 'Create New Role'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#6B7280] hover:text-[#111827]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    Role Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Area Secretary - Admin"
                    className="w-full px-3 py-2 border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A1315]/20 focus:border-[#7A1315]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    Data Scope <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={dataScope}
                    onChange={(e) => setDataScope(e.target.value as 'ALL' | 'ASSIGNED_AREA')}
                    className="w-full px-3 py-2 border border-[#D1D5DB] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#7A1315]/20 focus:border-[#7A1315]"
                  >
                    <option value="ASSIGNED_AREA">Assigned Area Only</option>
                    <option value="ALL">All Data (State / Zonal)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#374151] mb-1">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief note about what this role can access"
                  className="w-full px-3 py-2 border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A1315]/20 focus:border-[#7A1315]"
                />
              </div>

              {/* Permission Checkboxes grouped by Module */}
              <div className="space-y-3 pt-2">
                <p className="font-bold text-[#111827]">Assign Rights</p>
                {GROUPS.map((group) => {
                  const items = ALL_PERMISSIONS.filter((p) => p.group === group);
                  const allChecked = items.every((p) => permissions.includes(p.key));
                  return (
                    <div
                      key={group}
                      className="border border-[#E5E7EB] rounded-md overflow-hidden"
                    >
                      <div className="bg-[#F9FAFB] px-3.5 py-2 border-b border-[#E5E7EB] flex items-center justify-between">
                        <span className="font-semibold text-[#1F2937]">{group}</span>
                        <button
                          type="button"
                          onClick={() => toggleGroup(group)}
                          className="text-[11px] font-semibold text-[#7A1315] hover:underline"
                        >
                          {allChecked ? 'Clear all' : 'Select all'}
                        </button>
                      </div>
                      <div className="p-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {items.map((perm) => (
                          <label
                            key={perm.key}
                            className="flex items-center gap-2 cursor-pointer text-[#374151]"
                          >
                            <input
                              type="checkbox"
                              checked={permissions.includes(perm.key)}
                              onChange={() => togglePermission(perm.key)}
                              className="rounded border-[#D1D5DB] text-[#7A1315] focus:ring-[#7A1315]"
                            />
                            <span>{perm.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-[#D1D5DB] text-[#374151] font-semibold hover:bg-[#F9FAFB]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-md bg-[#7A1315] hover:bg-[#5E0E10] text-white font-semibold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingRole ? 'Save Changes' : 'Create Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}