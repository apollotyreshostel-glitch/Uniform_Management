import React, { useState } from 'react';
import { Plus, Edit3, Trash2, KeyRound, Shield, UserCheck, UserX } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Modal, ConfirmDialog } from '../ui/Primitives';
import { MODULE_KEYS, PERMISSION_ACTIONS } from '../../utils/inventory';
import { formatDateTime } from '../../utils/formatters';

export function UsersTab({ canCreate, canEdit, canDelete }) {
  const { state, roleMap, saveUser, deleteUser, resetUserPassword } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [pwUser, setPwUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [delUser, setDelUser] = useState(null);
  const [form, setForm] = useState({
    id: null,
    name: '',
    username: '',
    email: '',
    department: '',
    roleId: state.roles[0]?.id || '',
    password: 'Password@123',
    active: true,
  });

  const openCreate = () => {
    setForm({
      id: null,
      name: '',
      username: '',
      email: '',
      department: 'Central Store',
      roleId: state.roles[1]?.id || state.roles[0]?.id || '',
      password: 'Password@123',
      active: true,
    });
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setForm({ ...u });
    setModalOpen(true);
  };

  return (
    <div className="surface-card overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-[#26213c] flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">User Management</h3>
          <p className="text-xs text-slate-500">{state.users.length} registered system users</p>
        </div>
        {canCreate && (
          <button type="button" onClick={openCreate} className="btn-primary !py-1.5 !px-3 !text-xs">
            <Plus className="w-3.5 h-3.5" /> Add User
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="table-header">
            <tr>
              <th className="px-4 py-3 text-left">User</th>
              <th className="px-4 py-3 text-left">Email</th>
              <th className="px-4 py-3 text-left">Department</th>
              <th className="px-4 py-3 text-left">Role</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-left">Last Login</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
            {state.users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900 dark:text-white">{u.name}</div>
                  <div className="text-[10px] text-slate-400">@{u.username}</div>
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                <td className="px-4 py-3 text-slate-500">{u.department || '—'}</td>
                <td className="px-4 py-3"><Badge variant="brand">{roleMap[u.roleId]?.name || '—'}</Badge></td>
                <td className="px-4 py-3 text-center">
                  <Badge variant={u.active ? 'success' : 'danger'}>{u.active ? 'Active' : 'Inactive'}</Badge>
                </td>
                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDateTime(u.lastLogin)}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => saveUser({ ...u, active: !u.active })}
                          title={u.active ? 'Deactivate user' : 'Activate user'}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                        >
                          {u.active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPwUser(u);
                            setNewPassword('');
                          }}
                          title="Reset Password"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/30"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          title="Edit User"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-50 dark:hover:bg-brand-900/30"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDelUser(u)}
                        title="Delete User"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit User Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit User' : 'Create User'}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="user-form" className="btn-primary">Save User</button>
          </>
        }
      >
        <form
          id="user-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.name.trim() || !form.email.trim()) return;
            saveUser(form);
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <input required type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input-base" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Username *</label>
              <input required type="text" value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} className="input-base" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email *</label>
              <input required type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="input-base" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Department</label>
              <input type="text" value={form.department} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))} className="input-base" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Role</label>
              <select value={form.roleId} onChange={(e) => setForm((p) => ({ ...p, roleId: e.target.value }))} className="input-base">
                {state.roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            {!form.id && (
              <div>
                <label className="block text-xs font-semibold mb-1">Temporary Password</label>
                <input type="text" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} className="input-base" />
              </div>
            )}
          </div>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={Boolean(form.active)} onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))} className="rounded text-brand-600" />
            Account active
          </label>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(pwUser)}
        onClose={() => setPwUser(null)}
        title="Reset Password"
        subtitle={`Set a new demo password for ${pwUser?.name}`}
        size="sm"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setPwUser(null)}>Cancel</button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                if (!newPassword.trim()) return;
                resetUserPassword(pwUser.id, newPassword.trim());
                setPwUser(null);
              }}
            >
              Reset Password
            </button>
          </>
        }
      >
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Enter new password..."
          className="input-base"
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(delUser)}
        onClose={() => setDelUser(null)}
        onConfirm={() => deleteUser(delUser.id)}
        title="Delete User"
        message={`Remove user "${delUser?.name}" permanently?`}
      />
    </div>
  );
}

function emptyMatrix() {
  const obj = {};
  MODULE_KEYS.forEach((m) => {
    obj[m.id] = { view: false, create: false, edit: false, delete: false, export: false };
  });
  return obj;
}

export function RolesTab({ canCreate, canEdit, canDelete }) {
  const { state, saveRole, deleteRole } = useApp();
  const [selectedRoleId, setSelectedRoleId] = useState(state.roles[0]?.id || '');
  const [modalOpen, setModalOpen] = useState(false);
  const [delRole, setDelRole] = useState(null);
  const [roleForm, setRoleForm] = useState({ name: '', description: '' });

  const selectedRole = state.roles.find((r) => r.id === selectedRoleId) || state.roles[0];

  const togglePerm = (moduleKey, action) => {
    if (!canEdit || !selectedRole) return;
    const nextVal = !selectedRole.permissions?.[moduleKey]?.[action];
    const nextPerms = {
      ...selectedRole.permissions,
      [moduleKey]: {
        ...(selectedRole.permissions?.[moduleKey] || {}),
        [action]: nextVal,
      },
    };
    saveRole({ ...selectedRole, permissions: nextPerms });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Role List */}
      <div className="surface-card p-4 lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-brand-600" /> Roles
          </h3>
          {canCreate && (
            <button
              type="button"
              onClick={() => {
                setRoleForm({ name: '', description: '' });
                setModalOpen(true);
              }}
              className="btn-primary !py-1 !px-2.5 !text-xs"
            >
              <Plus className="w-3.5 h-3.5" /> New Role
            </button>
          )}
        </div>
        <div className="space-y-2">
          {state.roles.map((r) => {
            const active = selectedRole?.id === r.id;
            const userCount = state.users.filter((u) => u.roleId === r.id).length;
            return (
              <div
                key={r.id}
                onClick={() => setSelectedRoleId(r.id)}
                className={`p-3 rounded-xl border cursor-pointer transition ${
                  active
                    ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-900/25'
                    : 'border-slate-200/80 dark:border-[#2e2948] hover:border-brand-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      {r.name}
                      {r.system && <Badge variant="brand">System</Badge>}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{r.description}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{userCount} assigned user(s)</p>
                  </div>
                  {canDelete && !r.system && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDelRole(r);
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Permissions Matrix */}
      <div className="surface-card overflow-hidden lg:col-span-8">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-[#26213c]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Permission Matrix: {selectedRole?.name}
          </h3>
          <p className="text-xs text-slate-500">
            Changes immediately control sidebar navigation and action buttons. Switch user in top-right menu to test.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="table-header">
              <tr>
                <th className="px-5 py-3 text-left">Module</th>
                {PERMISSION_ACTIONS.map((a) => (
                  <th key={a} className="px-4 py-3 text-center uppercase">
                    {a}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
              {MODULE_KEYS.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                  <td className="px-5 py-3 font-semibold text-slate-800 dark:text-slate-100">{m.label}</td>
                  {PERMISSION_ACTIONS.map((act) => {
                    const checked = Boolean(selectedRole?.permissions?.[m.id]?.[act]);
                    return (
                      <td key={act} className="px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={checked}
                          onChange={() => togglePerm(m.id, act)}
                          className="w-4 h-4 rounded border-slate-300 text-brand-700 focus:ring-brand-500 cursor-pointer"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Custom Role"
        size="sm"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                if (!roleForm.name.trim()) return;
                saveRole({ name: roleForm.name.trim(), description: roleForm.description.trim(), permissions: emptyMatrix() });
                setModalOpen(false);
              }}
            >
              Create Role
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Role Name *</label>
            <input type="text" value={roleForm.name} onChange={(e) => setRoleForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Shift Supervisor" className="input-base" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea rows={2} value={roleForm.description} onChange={(e) => setRoleForm((p) => ({ ...p, description: e.target.value }))} className="input-base" />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(delRole)}
        onClose={() => setDelRole(null)}
        onConfirm={() => deleteRole(delRole.id)}
        title="Delete Role"
        message={`Delete role "${delRole?.name}"? Roles assigned to active users cannot be deleted.`}
      />
    </div>
  );
}
