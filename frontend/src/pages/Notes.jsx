import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Edit3,
  Trash2,
  Clock,
  StickyNote,
  Calendar,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePermissions } from '../hooks/usePermissions';
import { Badge, Modal, ConfirmDialog, EmptyState } from '../components/ui/Primitives';
import { AccessDenied } from '../components/ui/Feedback';
import { formatDate, isOverdue, todayISO } from '../utils/formatters';

export function NotesPage() {
  const { state, userMap, saveNote, toggleNoteStatus, deleteNote } = useApp();
  const { canView, canCreate, canEdit, canDelete } = usePermissions('notes');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    id: null,
    title: '',
    description: '',
    priority: 'Medium',
    dueDate: todayISO(),
    assignedUserId: state.activeUserId,
    status: 'Pending',
  });

  const stats = useMemo(() => {
    const total = state.notes.length;
    const completed = state.notes.filter((n) => n.status === 'Completed').length;
    const overdue = state.notes.filter((n) => isOverdue(n.dueDate, n.status)).length;
    const pending = total - completed;
    return { total, pending, completed, overdue };
  }, [state.notes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.notes
      .filter((n) => {
        if (statusFilter === 'Overdue' && !isOverdue(n.dueDate, n.status)) return false;
        if (statusFilter === 'Pending' && n.status !== 'Pending') return false;
        if (statusFilter === 'Completed' && n.status !== 'Completed') return false;
        if (priorityFilter !== 'All' && n.priority !== priorityFilter) return false;
        if (q && !`${n.title} ${n.description}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'Pending' ? -1 : 1;
        return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
      });
  }, [state.notes, search, statusFilter, priorityFilter]);

  const openCreate = () => {
    setForm({
      id: null,
      title: '',
      description: '',
      priority: 'Medium',
      dueDate: todayISO(),
      assignedUserId: state.activeUserId,
      status: 'Pending',
    });
    setModalOpen(true);
  };

  const openEdit = (note) => {
    setForm({ ...note });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    saveNote(form);
    setModalOpen(false);
  };

  if (!canView) return <AccessDenied moduleName="Notes" />;

  return (
    <div className="space-y-6">
      {/* Quick summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Tasks', value: stats.total, color: 'text-slate-900 dark:text-white' },
          { label: 'Pending', value: stats.pending, color: 'text-brand-700 dark:text-brand-300' },
          { label: 'Completed', value: stats.completed, color: 'text-emerald-700 dark:text-emerald-400' },
          { label: 'Overdue', value: stats.overdue, color: 'text-rose-600 dark:text-rose-400' },
        ].map((s) => (
          <div key={s.label} className="surface-card p-4">
            <p className="text-xs font-medium text-slate-500">{s.label}</p>
            <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters & Add */}
      <div className="surface-card p-4 flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="input-base pl-9 !py-1.5 !text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-base !w-auto !py-1.5 !text-xs"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
            <option value="Overdue">Overdue</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="input-base !w-auto !py-1.5 !text-xs"
          >
            <option value="All">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
        {canCreate && (
          <button type="button" onClick={openCreate} className="btn-primary !py-2 !text-xs">
            <Plus className="w-4 h-4" /> New Task
          </button>
        )}
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {filtered.length ? (
          filtered.map((note) => {
            const overdue = isOverdue(note.dueDate, note.status);
            const done = note.status === 'Completed';
            const priorityVariant =
              note.priority === 'High'
                ? 'danger'
                : note.priority === 'Medium'
                ? 'warning'
                : 'info';
            return (
              <div
                key={note.id}
                className={`surface-card p-4 sm:p-5 flex items-start gap-3.5 transition ${
                  overdue ? 'border-rose-300/80 dark:border-rose-800/60 bg-rose-50/20 dark:bg-rose-950/10' : ''
                } ${done ? 'opacity-70' : ''}`}
              >
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => toggleNoteStatus(note.id)}
                  className="mt-0.5 text-slate-400 hover:text-brand-700 dark:hover:text-brand-300 disabled:cursor-default shrink-0"
                  title={done ? 'Mark as pending' : 'Mark as completed'}
                >
                  {done ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4
                      className={`text-sm font-bold ${
                        done ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {note.title}
                    </h4>
                    <Badge variant={priorityVariant}>{note.priority}</Badge>
                    {overdue && (
                      <Badge variant="danger">
                        <Clock className="w-3 h-3" /> Overdue
                      </Badge>
                    )}
                    {done && <Badge variant="success">Completed</Badge>}
                  </div>
                  {note.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {note.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-4 mt-3 text-[11px] text-slate-500">
                    <span className={`inline-flex items-center gap-1 ${overdue ? 'text-rose-600 font-semibold' : ''}`}>
                      <Calendar className="w-3.5 h-3.5" />
                      Due: {formatDate(note.dueDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      {userMap[note.assignedUserId]?.name || 'Unassigned'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEdit(note)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-50 dark:hover:bg-brand-900/30"
                      title="Edit task"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(note)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      title="Delete task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="surface-card">
            <EmptyState
              icon={StickyNote}
              title="No tasks found"
              description="Create a new store task or adjust your status/priority filters."
            />
          </div>
        )}
      </div>

      {/* Add/Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Task' : 'Create Task'}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="note-form" className="btn-primary">Save Task</button>
          </>
        }
      >
        <form id="note-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Task Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Follow up with uniform supplier"
              className="input-base"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Additional task notes..."
              className="input-base"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                className="input-base"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                className="input-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Assigned User</label>
              <select
                value={form.assignedUserId}
                onChange={(e) => setForm((p) => ({ ...p, assignedUserId: e.target.value }))}
                className="input-base"
              >
                {state.users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className="input-base"
            >
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteNote(deleteTarget.id)}
        title="Delete Task"
        message={`Delete task "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
