import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../context/AppContext';
import type { Exam } from '../types';
import {
  formatDisplayDate,
  getDaysRemaining,
  getTodayDateString,
} from '../utils/date';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';

type ExamFilter = 'all' | 'upcoming' | 'past';

export function ExamsPage() {
  const { data, addExam, updateExam, deleteExam } = useAppData();
  const today = getTodayDateString();

  const [filter, setFilter] = useState<ExamFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [examName, setExamName] = useState('');
  const [examSubject, setExamSubject] = useState('');
  const [examDate, setExamDate] = useState(today);
  const [examNotes, setExamNotes] = useState('');
  const [formError, setFormError] = useState('');

  const [examToDelete, setExamToDelete] = useState<Exam | null>(null);

  const enrichedExams = useMemo(() => {
    const items = data.exams.map((exam) => ({
      exam,
      daysRemaining: getDaysRemaining(exam.date, today),
    }));

    const upcoming = items
      .filter((i) => i.daysRemaining >= 0)
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
    const past = items
      .filter((i) => i.daysRemaining < 0)
      .sort((a, b) => b.daysRemaining - a.daysRemaining);

    return {
      all: [...upcoming, ...past],
      upcoming,
      past,
      soonCount: upcoming.filter((i) => i.daysRemaining <= 7).length,
    };
  }, [data.exams, today]);

  const visibleExams =
    filter === 'upcoming'
      ? enrichedExams.upcoming
      : filter === 'past'
        ? enrichedExams.past
        : enrichedExams.all;

  const openAddModal = () => {
    setEditingExam(null);
    setExamName('');
    setExamSubject('');
    setExamDate(today);
    setExamNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (exam: Exam) => {
    setEditingExam(exam);
    setExamName(exam.name);
    setExamSubject(exam.subject);
    setExamDate(exam.date);
    setExamNotes(exam.notes);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = examName.trim();
    const trimmedSubject = examSubject.trim();

    if (!trimmedName) {
      setFormError('Exam name is required.');
      return;
    }
    if (!trimmedSubject) {
      setFormError('Subject is required.');
      return;
    }
    if (!examDate) {
      setFormError('Examination date is required.');
      return;
    }

    if (editingExam) {
      const ok = updateExam(editingExam.id, {
        name: trimmedName,
        subject: trimmedSubject,
        date: examDate,
        notes: examNotes.trim(),
      });
      if (ok) setModalOpen(false);
    } else {
      const ok = addExam({
        name: trimmedName,
        subject: trimmedSubject,
        date: examDate,
        notes: examNotes.trim(),
      });
      if (ok) setModalOpen(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Exam Countdown</h1>
          <p className="text-sm text-slate-500 mt-1">
            Keep track of upcoming exams with automatic countdowns and soon-due highlights.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 transition-colors shadow-sm shadow-violet-600/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Exam</span>
        </button>
      </div>

      {/* Summary & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-[#F4EEFF] to-[#EADFFF] rounded-2xl p-5 border border-[#D7C6FD] shadow-xs">
          <span className="text-xs font-bold text-violet-800 uppercase tracking-wide">
            Upcoming Exams
          </span>
          <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {enrichedExams.upcoming.length}
          </p>
          <p className="text-xs text-violet-900/75 mt-1">
            {enrichedExams.upcoming[0]
              ? `Next: ${enrichedExams.upcoming[0].exam.name}`
              : 'No upcoming exams scheduled'}
          </p>
        </div>

        <div className="bg-gradient-to-br from-[#FFF8E6] to-[#FFECC2] rounded-2xl p-5 border border-[#FCD68A] shadow-xs">
          <span className="text-xs font-bold text-amber-800 uppercase tracking-wide">
            Approaching Soon (≤ 7 days)
          </span>
          <p className="text-3xl font-bold text-amber-700 mt-2 tabular-nums">
            {enrichedExams.soonCount}
          </p>
          <p className="text-xs text-amber-900/75 mt-1">Highlighted for quick focus</p>
        </div>

        <div className="bg-gradient-to-br from-[#EDF5FF] to-[#DCEBFF] rounded-2xl p-5 border border-[#BAD6FE] shadow-xs">
          <span className="text-xs font-bold text-sky-800 uppercase tracking-wide">
            Past Exams
          </span>
          <p className="text-3xl font-bold text-slate-700 mt-2 tabular-nums">
            {enrichedExams.past.length}
          </p>
          <p className="text-xs text-sky-900/75 mt-1">Completed exam dates</p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2" role="tablist" aria-label="Filter exams">
        {(
          [
            { id: 'all', label: 'All', count: enrichedExams.all.length },
            { id: 'upcoming', label: 'Upcoming', count: enrichedExams.upcoming.length },
            { id: 'past', label: 'Past', count: enrichedExams.past.length },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                active
                  ? 'bg-violet-600 text-white'
                  : 'bg-white text-slate-600 border border-[#E8E4EF] hover:bg-violet-50 hover:text-violet-700'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 rounded-full text-[11px] tabular-nums ${
                  active ? 'bg-violet-500 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Exam List */}
      {visibleExams.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={data.exams.length === 0 ? 'No exams scheduled yet' : 'No exams in this view'}
          description={
            data.exams.length === 0
              ? 'Add midterms, finals, or quizzes to automatically calculate remaining days.'
              : 'Switch tabs or add a new exam date.'
          }
          actionLabel={data.exams.length === 0 ? 'Add Your First Exam' : 'Show All Exams'}
          onAction={data.exams.length === 0 ? openAddModal : () => setFilter('all')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleExams.map(({ exam, daysRemaining }) => {
            const isPast = daysRemaining < 0;
            const isToday = daysRemaining === 0;
            const isSoon = daysRemaining > 0 && daysRemaining <= 7;
            const daysAgo = Math.abs(daysRemaining);

            return (
              <article
                key={exam.id}
                className={`rounded-2xl p-5 border border-t-4 shadow-xs transition-all flex flex-col justify-between gap-4 ${
                  isToday
                    ? 'bg-[#FFF1F4] border-[#FCC2D5] border-t-[#FB7185]'
                    : isSoon
                      ? 'bg-[#FFF9EB] border-[#FCD68A] border-t-[#FBBF24]'
                      : isPast
                        ? 'bg-[#F3F5FA] border-[#DCE1EE] border-t-[#94A3B8] opacity-85'
                        : 'bg-white/95 border-[#D8CCFC] border-t-[#A78BFA]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700">
                        {exam.subject}
                      </span>
                      {(isToday || isSoon) && (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            isToday
                              ? 'bg-rose-600 text-white'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3" />
                          <span>{isToday ? 'Exam Day' : 'Approaching Soon'}</span>
                        </span>
                      )}
                      {isPast && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-600">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Past Exam</span>
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 mt-2 break-words">
                      {exam.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Date: {formatDisplayDate(exam.date)}
                    </p>
                    {exam.notes && (
                      <p className="text-xs text-slate-600 mt-2 break-words">{exam.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(exam)}
                      aria-label={`Edit "${exam.name}"`}
                      className="p-2 rounded-lg text-slate-500 hover:text-violet-700 hover:bg-violet-50 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExamToDelete(exam)}
                      aria-label={`Delete "${exam.name}"`}
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between">
                  {isPast ? (
                    <span className="text-sm font-semibold text-slate-500">
                      Completed · {daysAgo} {daysAgo === 1 ? 'day' : 'days'} ago
                    </span>
                  ) : isToday ? (
                    <span className="text-sm font-bold text-rose-600">
                      Scheduled for Today
                    </span>
                  ) : (
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={`text-2xl font-bold tabular-nums ${
                          isSoon ? 'text-amber-700' : 'text-violet-700'
                        }`}
                      >
                        {daysRemaining}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">
                        {daysRemaining === 1 ? 'day remaining' : 'days remaining'}
                      </span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Exam Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExam ? 'Edit Exam' : 'Add Exam'}
        subtitle="Remaining days are calculated automatically from today's date."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="exam-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Exam Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="exam-name"
              type="text"
              value={examName}
              onChange={(e) => {
                setExamName(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="e.g., Midterm Examination"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
          </div>

          <div>
            <label htmlFor="exam-subject" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Subject <span className="text-rose-500">*</span>
            </label>
            <input
              id="exam-subject"
              type="text"
              value={examSubject}
              onChange={(e) => {
                setExamSubject(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="e.g., Linear Algebra"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
            {data.subjects.length > 0 && (
              <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-slate-400">Subjects:</span>
                {data.subjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setExamSubject(s.name)}
                    className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 hover:bg-violet-100 cursor-pointer"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="exam-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Examination Date <span className="text-rose-500">*</span>
            </label>
            <input
              id="exam-date"
              type="date"
              value={examDate}
              onChange={(e) => {
                setExamDate(e.target.value);
                if (formError) setFormError('');
              }}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
          </div>

          <div>
            <label htmlFor="exam-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              id="exam-notes"
              rows={2}
              value={examNotes}
              onChange={(e) => setExamNotes(e.target.value)}
              placeholder="Syllabus topics, room number, exam format..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-xl cursor-pointer"
            >
              {editingExam ? 'Save Changes' : 'Add Exam'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={examToDelete !== null}
        onClose={() => setExamToDelete(null)}
        onConfirm={() => {
          if (examToDelete) deleteExam(examToDelete.id);
        }}
        title="Delete Exam"
        message={
          examToDelete
            ? `Are you sure you want to delete "${examToDelete.name}"?`
            : ''
        }
        confirmLabel="Delete Exam"
      />
    </div>
  );
}
