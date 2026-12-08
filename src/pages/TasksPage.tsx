import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  Circle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAppData } from '../context/AppContext';
import type { Priority, Task } from '../types';
import {
  PRIORITY_WEIGHT,
  getSubjectColorMeta,
  type TaskFilterOption,
  type TaskSortOption,
} from '../utils/calculations';
import { formatDisplayDate, getTodayDateString } from '../utils/date';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';

interface TaskFormState {
  title: string;
  description: string;
  subjectId: string;
  dueDate: string;
  priority: Priority;
}

function getInitialFormState(task?: Task): TaskFormState {
  if (task) {
    return {
      title: task.title,
      description: task.description,
      subjectId: task.subjectId,
      dueDate: task.dueDate,
      priority: task.priority,
    };
  }
  return {
    title: '',
    description: '',
    subjectId: '',
    dueDate: getTodayDateString(),
    priority: 'medium',
  };
}

export function TasksPage() {
  const { data, addTask, updateTask, deleteTask, toggleTaskStatus } = useAppData();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<TaskFilterOption>('all');
  const [sort, setSort] = useState<TaskSortOption>('date-asc');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskFormState>(() => getInitialFormState());
  const [formError, setFormError] = useState('');

  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  const today = getTodayDateString();

  const subjectMap = useMemo(
    () => new Map(data.subjects.map((s) => [s.id, s])),
    [data.subjects]
  );

  const counts = useMemo(() => {
    const completed = data.tasks.filter((t) => t.status === 'completed').length;
    return {
      all: data.tasks.length,
      pending: data.tasks.length - completed,
      completed,
    };
  }, [data.tasks]);

  const visibleTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = data.tasks.filter((task) => {
      if (filter !== 'all' && task.status !== filter) return false;
      if (!q) return true;
      const subjectName = subjectMap.get(task.subjectId)?.name.toLowerCase() ?? '';
      return (
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        subjectName.includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case 'date-asc': {
          const cmp = a.dueDate.localeCompare(b.dueDate);
          return cmp !== 0 ? cmp : PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        }
        case 'date-desc': {
          const cmp = b.dueDate.localeCompare(a.dueDate);
          return cmp !== 0 ? cmp : PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        }
        case 'priority-desc': {
          const cmp = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
          return cmp !== 0 ? cmp : a.dueDate.localeCompare(b.dueDate);
        }
        case 'priority-asc': {
          const cmp = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
          return cmp !== 0 ? cmp : a.dueDate.localeCompare(b.dueDate);
        }
      }
    });
  }, [data.tasks, filter, search, sort, subjectMap]);

  const openAddModal = () => {
    setEditingTask(null);
    setForm(getInitialFormState());
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setForm(getInitialFormState(task));
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingTask(null);
    setFormError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      setFormError('Task title is required.');
      return;
    }
    if (!form.dueDate) {
      setFormError('Due date is required.');
      return;
    }

    if (editingTask) {
      const ok = updateTask(editingTask.id, {
        title: trimmedTitle,
        description: form.description.trim(),
        subjectId: form.subjectId,
        dueDate: form.dueDate,
        priority: form.priority,
      });
      if (ok) closeModal();
    } else {
      const ok = addTask({
        title: trimmedTitle,
        description: form.description.trim(),
        subjectId: form.subjectId,
        dueDate: form.dueDate,
        priority: form.priority,
        status: 'pending',
      });
      if (ok) closeModal();
    }
  };

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Task Manager</h1>
          <p className="text-sm text-slate-500 mt-1">
            Organize assignments, deadlines, and priorities across all your subjects.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 transition-colors shadow-sm shadow-violet-600/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Task</span>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="bg-gradient-to-r from-[#F4EEFF] via-white to-[#EDF5FF] rounded-2xl p-4 border border-[#DDD1FA] shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by title, description, or subject..."
              aria-label="Search tasks"
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear task search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort */}
          <div className="flex items-center gap-2">
            <label htmlFor="task-sort" className="text-xs font-semibold text-slate-500 whitespace-nowrap">
              Sort by:
            </label>
            <select
              id="task-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as TaskSortOption)}
              className="px-3 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-violet-500/40 cursor-pointer"
            >
              <option value="date-asc">Due Date (Earliest)</option>
              <option value="date-desc">Due Date (Latest)</option>
              <option value="priority-desc">Priority (High → Low)</option>
              <option value="priority-asc">Priority (Low → High)</option>
            </select>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 flex-wrap" role="tablist" aria-label="Filter tasks">
          {(['all', 'pending', 'completed'] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-[#FAF8F5] text-slate-600 hover:bg-[#F3EEFF] hover:text-violet-700'
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] tabular-nums ${
                    active ? 'bg-violet-500 text-white' : 'bg-white text-slate-500'
                  }`}
                >
                  {counts[tab]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Task List */}
      {visibleTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title={
            data.tasks.length === 0
              ? 'No tasks yet'
              : 'No tasks match your current filters'
          }
          description={
            data.tasks.length === 0
              ? 'Create your first assignment, homework, or study task to stay on top of deadlines.'
              : 'Try adjusting your search text or switching the status filter tab.'
          }
          actionLabel={data.tasks.length === 0 ? 'Add Your First Task' : 'Reset Filters'}
          onAction={
            data.tasks.length === 0
              ? openAddModal
              : () => {
                  setSearch('');
                  setFilter('all');
                }
          }
        />
      ) : (
        <div className="space-y-3">
          {visibleTasks.map((task) => {
            const subject = subjectMap.get(task.subjectId);
            const subjectColor = subject ? getSubjectColorMeta(subject.color) : null;
            const isCompleted = task.status === 'completed';
            const isOverdue = !isCompleted && task.dueDate < today;
            const isDueToday = !isCompleted && task.dueDate === today;

            return (
              <article
                key={task.id}
                className={`rounded-2xl p-4 sm:p-5 border border-l-4 transition-all ${
                  isCompleted
                    ? 'bg-[#F4FBF8] border-[#CBEFE0] border-l-[#34D399] opacity-85'
                    : isOverdue
                      ? 'bg-[#FFF5F7] border-[#FCC8D7] border-l-[#FB7185] shadow-xs'
                      : task.priority === 'high'
                        ? 'bg-white/95 border-[#E2D6FE] border-l-[#F472B6] shadow-xs hover:border-violet-300'
                        : task.priority === 'medium'
                          ? 'bg-white/95 border-[#E2D6FE] border-l-[#FBBF24] shadow-xs hover:border-violet-300'
                          : 'bg-white/95 border-[#E2D6FE] border-l-[#7DD3FC] shadow-xs hover:border-violet-300'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => toggleTaskStatus(task.id)}
                    aria-label={
                      isCompleted
                        ? `Mark "${task.title}" as pending`
                        : `Mark "${task.title}" as completed`
                    }
                    className="mt-0.5 shrink-0 cursor-pointer text-slate-400 hover:text-violet-600 transition-colors"
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 hover:text-violet-500" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div className="min-w-0">
                        <h3
                          className={`text-base font-semibold break-words ${
                            isCompleted ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </h3>
                        {task.description && (
                          <p className="text-sm text-slate-500 mt-1 break-words">
                            {task.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(task)}
                          aria-label={`Edit "${task.title}"`}
                          className="p-2 rounded-xl text-slate-500 hover:text-violet-700 hover:bg-violet-50 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setTaskToDelete(task)}
                          aria-label={`Delete "${task.title}"`}
                          className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      {subject && subjectColor ? (
                        <span
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${subjectColor.bg} ${subjectColor.text} ${subjectColor.border}`}
                        >
                          {subject.name}
                        </span>
                      ) : (
                        <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          General
                        </span>
                      )}

                      <span
                        className={`text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full ${
                          task.priority === 'high'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : task.priority === 'medium'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {task.priority} Priority
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          isOverdue
                            ? 'bg-rose-50 text-rose-700'
                            : isDueToday
                              ? 'bg-violet-50 text-violet-700'
                              : 'bg-[#FAF8F5] text-slate-600 border border-[#E8E4EF]'
                        }`}
                      >
                        <Calendar className="w-3 h-3" />
                        <span>
                          {isOverdue
                            ? `Overdue · ${formatDisplayDate(task.dueDate)}`
                            : isDueToday
                              ? 'Due Today'
                              : formatDisplayDate(task.dueDate)}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Task Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingTask ? 'Edit Task' : 'Add New Task'}
        subtitle={
          editingTask
            ? 'Update task details below.'
            : 'Fill in the details to schedule a new task.'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700"
            >
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="task-title"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Task Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={form.title}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, title: e.target.value }));
                if (formError) setFormError('');
              }}
              placeholder="e.g., Complete Calculus Assignment 3"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-400"
            />
          </div>

          <div>
            <label
              htmlFor="task-desc"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Description
            </label>
            <textarea
              id="task-desc"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Optional notes, chapters, or submission instructions..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-400 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="task-subject"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Subject
              </label>
              <select
                id="task-subject"
                value={form.subjectId}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, subjectId: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              >
                <option value="">General (No Subject)</option>
                {data.subjects.map((subj) => (
                  <option key={subj.id} value={subj.id}>
                    {subj.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-due"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Due Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="task-due"
                type="date"
                value={form.dueDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, dueDate: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Priority
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as const).map((level) => {
                const active = form.priority === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, priority: level }))}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                      active
                        ? level === 'high'
                          ? 'bg-rose-50 border-rose-300 text-rose-700'
                          : level === 'medium'
                            ? 'bg-amber-50 border-amber-300 text-amber-700'
                            : 'bg-blue-50 border-blue-300 text-blue-700'
                        : 'bg-[#FAF8F5] border-[#E8E4EF] text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-xl shadow-sm shadow-violet-600/20 cursor-pointer"
            >
              {editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={taskToDelete !== null}
        onClose={() => setTaskToDelete(null)}
        onConfirm={() => {
          if (taskToDelete) deleteTask(taskToDelete.id);
        }}
        title="Delete Task"
        message={
          taskToDelete
            ? `Are you sure you want to delete "${taskToDelete.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Task"
      />
    </div>
  );
}
