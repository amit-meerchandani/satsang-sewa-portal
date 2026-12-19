'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileSpreadsheet,
  KeyRound,
  LockOpen,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';

interface RoleOption {
  id: number;
  name: string;
  dataScope: 'ALL' | 'ASSIGNED_AREA';
  isSystem: boolean;
}

interface UserRecord {
  id: number;
  username: string;
  fullName: string;
  email: string | null;
  isActive: boolean;
  assignedAreas: string[];
  roleId: number;
  createdAt?: string;
  role: RoleOption;
}

type StatusFilter = 'ACTIVE' | 'INACTIVE' | 'ALL';

export default function UsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [availableAreas, setAvailableAreas] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Toolbar filters
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ACTIVE');
  const [searchQuery, setSearchQuery] = useState('');

  // Expandable row & selection state
  const [expandedIds, setExpandedIds] = useState<number[]>([]);

  // Create / Edit / Clone modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState<number | ''>('');
  const [assignedAreas, setAssignedAreas] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);

  // Inline Area multi-select dropdown state
  const [areaDropdownOpen, setAreaDropdownOpen] = useState(false);
  const [areaSearch, setAreaSearch] = useState('');
  const areaWrapperRef = useRef<HTMLDivElement>(null);

  // Reset password modal
  const [resetUser, setResetUser] = useState<UserRecord | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const loadData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [usersRes, rolesRes, areasRes] = await Promise.all([
        fetch('/api/users', { cache: 'no-store' }),
        fetch('/api/roles', { cache: 'no-store' }),
        fetch('/api/areas', { cache: 'no-store' }),
      ]);
      const usersData = await usersRes.json();
      const rolesData = await rolesRes.json();
      const areasData = await areasRes.json().catch(() => null);

      if (!usersRes.ok) throw new Error(usersData.error || 'Failed to load users');
      if (!rolesRes.ok) throw new Error(rolesData.error || 'Failed to load roles');

      setUsers(usersData.users || []);
      setRoles(rolesData.roles || []);
      if (areasRes.ok && Array.isArray(areasData?.areas)) {
        setAvailableAreas(areasData.areas);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Close area dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (areaWrapperRef.current && !areaWrapperRef.current.contains(e.target as Node)) {
        setAreaDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === 'ACTIVE' && !u.isActive) return false;
      if (statusFilter === 'INACTIVE' && u.isActive) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.role.name.toLowerCase().includes(q)
      );
    });
  }, [users, statusFilter, searchQuery]);

  const filteredAreaOptions = useMemo(() => {
    const q = areaSearch.trim().toLowerCase();
    if (!q) return availableAreas;
    return availableAreas.filter((a) => a.toLowerCase().includes(q));
  }, [availableAreas, areaSearch]);

  const selectedRole = roles.find((r) => r.id === Number(roleId));

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setUsername('');
    setFullName('');
    setEmail('');
    setPassword('');
    setRoleId(roles[0]?.id ?? '');
    setAssignedAreas([]);
    setAreaSearch('');
    setAreaDropdownOpen(false);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (user: UserRecord) => {
    setEditingUser(user);
    setUsername(user.username);
    setFullName(user.fullName);
    setEmail(user.email || '');
    setPassword('');
    setRoleId(user.roleId);
    setAssignedAreas(Array.isArray(user.assignedAreas) ? user.assignedAreas : []);
    setAreaSearch('');
    setAreaDropdownOpen(false);
    setIsActive(user.isActive);
    setModalOpen(true);
  };

  const openCloneModal = (user: UserRecord) => {
    setEditingUser(null);
    setUsername('');
    setFullName('');
    setEmail('');
    setPassword('');
    setRoleId(user.roleId);
    setAssignedAreas(Array.isArray(user.assignedAreas) ? user.assignedAreas : []);
    setAreaSearch('');
    setAreaDropdownOpen(false);
    setIsActive(user.isActive);
    setModalOpen(true);
  };

  const toggleAreaSelection = (area: string) => {
    setAssignedAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const removeArea = (area: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setAssignedAreas((prev) => prev.filter((a) => a !== area));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (selectedRole?.dataScope === 'ASSIGNED_AREA' && assignedAreas.length === 0) {
      setError('Please select at least one assigned area.');
      return;
    }

    setSaving(true);
    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users';
      const method = editingUser ? 'PUT' : 'POST';
      const payload: Record<string, unknown> = {
        fullName,
        email: email || null,
        roleId: Number(roleId),
        assignedAreas: selectedRole?.dataScope === 'ALL' ? [] : assignedAreas,
        isActive,
      };
      if (!editingUser) payload.username = username;
      if (password.trim()) payload.password = password;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save user');

      setModalOpen(false);
      await loadData(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user: UserRecord) => {
    setError('');
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');
      await loadData(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to update status');
    }
  };

  const handleUnlockInactive = async () => {
    const inactiveUsers = users.filter((u) => !u.isActive);
    if (inactiveUsers.length === 0) {
      alert('No inactive/locked users to unlock.');
      return;
    }
    if (!confirm(`Unlock / activate all ${inactiveUsers.length} inactive user(s)?`)) return;
    setError('');
    try {
      await Promise.all(
        inactiveUsers.map((u) =>
          fetch(`/api/users/${u.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isActive: true }),
          })
        )
      );
      await loadData(true);
    } catch {
      setError('Failed to unlock users.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUser) return;
    setResetting(true);
    setError('');
    try {
      const res = await fetch(`/api/users/${resetUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset password');
      setResetUser(null);
      setNewPassword('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to reset password');
    } finally {
      setResetting(false);
    }
  };

  const handleDelete = async (user: UserRecord) => {
    if (!confirm(`Delete user "${user.fullName}" (@${user.username})?`)) return;
    setError('');
    try {
      const res = await fetch(`/api/users/${user.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete user');
      await loadData(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete user');
    }
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'Name', 'Role', 'Data Scope', 'Assigned Areas', 'Email', 'Active'];
    const rows = filteredUsers.map((u) => [
      u.username,
      `"${u.fullName.replace(/"/g, '""')}"`,
      `"${u.role.name.replace(/"/g, '""')}"`,
      u.role.dataScope === 'ALL' ? 'All Data' : 'Assigned Area Only',
      `"${(u.assignedAreas || []).join(', ')}"`,
      u.email || '',
      u.isActive ? 'Yes' : 'No',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `users-export-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Page Title & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1F2937] flex items-center gap-2">
            <Users className="text-[#7A1315]" size={22} />
            User Administration
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Manage portal accounts, roles, password resets, and area-wise access.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="userFilter" className="font-semibold text-[#374151]">
            User Filter
          </label>
          <select
            id="userFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="px-3 py-1.5 border border-[#D1D5DB] rounded-md bg-white text-[#111827] font-medium focus:outline-none focus:ring-2 focus:ring-[#7A1315]/20 focus:border-[#7A1315]"
          >
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="ALL">All</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      {/* Main Card */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden shadow-xs">
        {/* Action Toolbar */}
        <div className="px-4 py-3 border-b border-[#E5E7EB] bg-[#F9FAFB] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#7A1315] hover:bg-[#5E0E10] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus size={14} />
              New
            </button>

            <button
              type="button"
              onClick={handleUnlockInactive}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D1D5DB] bg-white hover:bg-[#F8EBEB] text-[#7A1315] text-xs font-semibold transition-colors cursor-pointer"
              title="Unlock / activate all inactive users"
            >
              <LockOpen size={14} />
              Unlock
            </button>

            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-[#374151] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              title="Refresh user list"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D1D5DB] bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-semibold transition-colors cursor-pointer"
              title="Export visible users to Excel/CSV"
            >
              <FileSpreadsheet size={14} />
              Export
            </button>
          </div>

          {/* Search */}
          <div className="relative w-full md:w-64">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6B7280]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, name, or role..."
              className="w-full pl-8 pr-3 py-1.5 border border-[#D1D5DB] rounded-md bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#7A1315]/20 focus:border-[#7A1315]"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-white border-b border-[#E5E7EB] text-[#374151] font-semibold">
                <th className="py-3 px-3 w-10" />
                <th className="py-3 px-2 w-12 text-center">Edit</th>
                <th className="py-3 px-2 w-12 text-center">Del</th>
                <th className="py-3 px-2 w-14 text-center">Clone</th>
                <th className="py-3 px-2 w-20 text-center">Reset PW</th>
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-center w-20">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-[#6B7280]">
                    Loading users...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-[#6B7280]">
                    No users match the current filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isExpanded = expandedIds.includes(user.id);
                  return (
                    <React.Fragment key={user.id}>
                      <tr className="hover:bg-[#F9FAFB] transition-colors">
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => toggleExpand(user.id)}
                            className="w-6 h-6 rounded-full bg-[#F8EBEB] text-[#7A1315] hover:bg-[#7A1315] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                            title={isExpanded ? 'Collapse details' : 'Expand details'}
                          >
                            {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                          </button>
                        </td>

                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => openEditModal(user)}
                            className="p-1.5 rounded text-[#7A1315] hover:bg-[#F8EBEB] cursor-pointer"
                            title="Edit user"
                          >
                            <Pencil size={15} />
                          </button>
                        </td>

                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleDelete(user)}
                            className="p-1.5 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Delete user"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>

                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => openCloneModal(user)}
                            className="p-1.5 rounded text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                            title="Clone user role & area settings"
                          >
                            <Copy size={15} />
                          </button>
                        </td>

                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setResetUser(user);
                              setNewPassword('');
                            }}
                            className="p-1.5 rounded text-[#374151] hover:bg-[#F8EBEB] hover:text-[#7A1315] cursor-pointer"
                            title="Reset password"
                          >
                            <KeyRound size={15} />
                          </button>
                        </td>

                        <td className="py-2.5 px-4">
                          <button
                            type="button"
                            onClick={() => openEditModal(user)}
                            className="font-semibold text-[#7A1315] hover:underline cursor-pointer"
                            title="Click to edit user"
                          >
                            {user.username}
                          </button>
                        </td>

                        <td className="py-2.5 px-4 font-medium text-[#111827]">{user.fullName}</td>

                        <td className="py-2.5 px-4">
                          <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-semibold bg-[#F8EBEB] text-[#7A1315] border border-[#7A1315]/20">
                            {user.role.name}
                          </span>
                        </td>

                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={user.isActive}
                            onChange={() => handleToggleActive(user)}
                            className="w-4 h-4 rounded border-[#D1D5DB] text-[#7A1315] accent-[#7A1315] focus:ring-[#7A1315] cursor-pointer"
                            title={user.isActive ? 'Deactivate user' : 'Activate user'}
                          />
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#FDF8F8]">
                          <td colSpan={9} className="px-6 py-3">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
                              <div>
                                <span className="text-[#6B7280] block">Email</span>
                                <span className="font-semibold text-[#111827]">
                                  {user.email || '—'}
                                </span>
                              </div>
                              <div>
                                <span className="text-[#6B7280] block">Data Scope</span>
                                <span className="font-semibold text-[#111827]">
                                  {user.role.dataScope === 'ALL'
                                    ? 'All Data (State / Zonal)'
                                    : 'Assigned Area Only'}
                                </span>
                              </div>
                              <div>
                                <span className="text-[#6B7280] block">Assigned Areas</span>
                                <span className="font-semibold text-[#111827]">
                                  {user.role.dataScope === 'ALL'
                                    ? 'All Areas'
                                    : user.assignedAreas.length > 0
                                    ? user.assignedAreas.join(', ')
                                    : 'None assigned'}
                                </span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Count */}
        <div className="px-4 py-2.5 border-t border-[#E5E7EB] bg-[#F9FAFB] text-[11px] text-[#6B7280]">
          Showing {filteredUsers.length} of {users.length} user(s)
        </div>
      </div>

      {/* Create / Edit / Clone User Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-lg border border-[#D1D5DB] shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827]">
                {editingUser ? `Edit User: ${editingUser.username}` : 'Create New User'}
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
                    ID / Username <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingUser)}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. jaipur_admin"
                    className="w-full px-3 py-2 border border-[#D1D5DB] rounded-md disabled:bg-[#F3F4F6] focus:outline-none focus:ring-2 focus:ring-[#7A1315]/20 focus:border-[#7A1315]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    className="w-full px-3 py-2 border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A1315]/20 focus:border-[#7A1315]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#374151] mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full px-3 py-2 border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A1315]/20 focus:border-[#7A1315]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    Password{' '}
                    {editingUser ? (
                      '(leave blank to keep)'
                    ) : (
                      <span className="text-rose-600">*</span>
                    )}
                  </label>
                  <input
                    type="password"
                    required={!editingUser}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full px-3 py-2 border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A1315]/20 focus:border-[#7A1315]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    Role <span className="text-rose-600">*</span>
                  </label>
                  <select
                    required
                    value={roleId}
                    onChange={(e) => setRoleId(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-[#D1D5DB] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#7A1315]/20 focus:border-[#7A1315]"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.dataScope === 'ALL' ? 'All Data' : 'Area Only'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedRole?.dataScope === 'ASSIGNED_AREA' && (
                <div ref={areaWrapperRef} className="relative w-full">
                  <label className="block font-semibold text-[#374151] mb-1">
                    Assigned Area(s) <span className="text-rose-600">*</span>
                  </label>

                  {/* Selected Chips Box */}
                  <div
                    onClick={() => setAreaDropdownOpen((prev) => !prev)}
                    className={`min-h-[38px] w-full px-3 py-1.5 rounded-md border bg-white flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      areaDropdownOpen
                        ? 'border-[#7A1315] ring-2 ring-[#7A1315]/20'
                        : 'border-[#D1D5DB] hover:border-[#9CA3AF]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 flex-1">
                      {assignedAreas.length === 0 ? (
                        <span className="text-[#9CA3AF]">Select one or more areas...</span>
                      ) : (
                        assignedAreas.map((area) => (
                          <span
                            key={area}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F8EBEB] text-[#7A1315] border border-[#7A1315]/20 font-medium"
                          >
                            {area}
                            <button
                              type="button"
                              onClick={(e) => removeArea(area, e)}
                              className="hover:text-rose-800 rounded-full p-0.5 cursor-pointer"
                              aria-label={`Remove ${area}`}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))
                      )}
                    </div>

                    <ChevronDown
                      size={15}
                      className={`text-[#6B7280] flex-shrink-0 transition-transform ${
                        areaDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </div>

                  {/* Dropdown Menu */}
                  {areaDropdownOpen && (
                    <div className="absolute z-50 mt-1.5 w-full bg-white border border-[#D1D5DB] rounded-md shadow-lg overflow-hidden">
                      <div className="p-2 border-b border-[#E5E7EB] bg-[#F9FAFB]">
                        <div className="relative">
                          <Search
                            size={13}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
                          />
                          <input
                            type="text"
                            value={areaSearch}
                            onChange={(e) => setAreaSearch(e.target.value)}
                            placeholder="Search area..."
                            className="w-full pl-8 pr-2.5 py-1.5 border border-[#D1D5DB] rounded bg-white text-xs focus:outline-none focus:border-[#7A1315]"
                          />
                        </div>
                      </div>

                      <ul className="max-h-44 overflow-y-auto py-1">
                        {filteredAreaOptions.length === 0 ? (
                          <li className="px-3 py-2 text-[#6B7280] text-center">
                            No matching areas found
                          </li>
                        ) : (
                          filteredAreaOptions.map((area) => {
                            const isSelected = assignedAreas.includes(area);
                            return (
                              <li
                                key={area}
                                onClick={() => toggleAreaSelection(area)}
                                className={`px-3 py-2 flex items-center justify-between cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'bg-[#F8EBEB]/70 text-[#7A1315] font-semibold'
                                    : 'text-[#374151] hover:bg-[#F3F4F6]'
                                }`}
                              >
                                <span>{area}</span>
                                {isSelected && <Check size={14} className="text-[#7A1315]" />}
                              </li>
                            );
                          })
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <label className="flex items-center gap-2 cursor-pointer text-[#374151]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-[#D1D5DB] text-[#7A1315] accent-[#7A1315]"
                />
                <span>Active (can log in)</span>
              </label>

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
                  {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Reset Password Modal */}
      {resetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-lg border border-[#D1D5DB] shadow-xl w-full max-w-sm">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827]">
                Reset Password — {resetUser.username}
              </h2>
              <button
                type="button"
                onClick={() => setResetUser(null)}
                className="text-[#6B7280] hover:text-[#111827]"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#374151] mb-1">
                  New Password <span className="text-rose-600">*</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-3 py-2 border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A1315]/20 focus:border-[#7A1315]"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetUser(null)}
                  className="px-4 py-2 rounded-md border border-[#D1D5DB] text-[#374151] font-semibold hover:bg-[#F9FAFB]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetting}
                  className="px-4 py-2 rounded-md bg-[#7A1315] hover:bg-[#5E0E10] text-white font-semibold disabled:opacity-60"
                >
                  {resetting ? 'Updating...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}