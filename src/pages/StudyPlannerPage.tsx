import { useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../context/AppContext';
import type { StudySession, Subject } from '../types';
import {
  SUBJECT_COLORS,
  formatDuration,
  getStudyMinutesForDate,
  getSubjectBreakdown,
  getSubjectColorMeta,
  getTotalStudyMinutes,
  getWeeklyStudyStats,
} from '../utils/calculations';
import { formatDisplayDate, getTodayDateString } from '../utils/date';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { ProgressRing, WeeklyStudyBarChart } from '../components/ui/Charts';

export function StudyPlannerPage() {
  const {
    data,
    addSubject,
    updateSubject,
    deleteSubject,
    addStudySession,
    updateStudySession,
    deleteStudySession,
    updateSettings,
  } = useAppData();

  const today = getTodayDateString();

  // Subject modal state
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjName, setSubjName] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [subjColor, setSubjColor] = useState<string>('violet');
  const [subjWeeklyGoalHours, setSubjWeeklyGoalHours] = useState('5');
  const [subjError, setSubjError] = useState('');
  const [subjectToDelete, setSubjectToDelete] = useState<Subject | null>(null);

  // Study session modal state
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [sessSubjectId, setSessSubjectId] = useState('');
  const [sessHours, setSessHours] = useState('1');
  const [sessMinutes, setSessMinutes] = useState('0');
  const [sessDate, setSessDate] = useState(today);
  const [sessNotes, setSessNotes] = useState('');
  const [sessError, setSessError] = useState('');
  const [sessionToDelete, setSessionToDelete] = useState<StudySession | null>(null);

  // Daily goal modal state
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalHours, setGoalHours] = useState('2');
  const [goalMins, setGoalMins] = useState('0');
  const [goalError, setGoalError] = useState('');

  const todayMinutes = useMemo(
    () => getStudyMinutesForDate(data.studySessions, today),
    [data.studySessions, today]
  );
  const totalAllTimeMinutes = useMemo(
    () => getTotalStudyMinutes(data.studySessions),
    [data.studySessions]
  );
  const weeklyStats = useMemo(
    () => getWeeklyStudyStats(data.studySessions),
    [data.studySessions]
  );
  const subjectBreakdown = useMemo(
    () => getSubjectBreakdown(data.subjects, data.studySessions),
    [data.subjects, data.studySessions]
  );
  const subjectMap = useMemo(
    () => new Map(data.subjects.map((s) => [s.id, s])),
    [data.subjects]
  );

  const sortedSessions = useMemo(
    () =>
      [...data.studySessions].sort((a, b) => {
        const d = b.date.localeCompare(a.date);
        return d !== 0 ? d : b.createdAt.localeCompare(a.createdAt);
      }),
    [data.studySessions]
  );

  const dailyGoalMinutes = data.settings.dailyStudyGoalMinutes;
  const dailyGoalPct =
    dailyGoalMinutes > 0
      ? Math.min(100, Math.round((todayMinutes / dailyGoalMinutes) * 100))
      : 0;

  // Subject Modal Handlers
  const openAddSubject = () => {
    setEditingSubject(null);
    setSubjName('');
    setSubjCode('');
    setSubjColor('violet');
    setSubjWeeklyGoalHours('5');
    setSubjError('');
    setSubjectModalOpen(true);
  };

  const openEditSubject = (subject: Subject) => {
    setEditingSubject(subject);
    setSubjName(subject.name);
    setSubjCode(subject.code);
    setSubjColor(subject.color);
    setSubjWeeklyGoalHours(String(Math.round((subject.weeklyGoalMinutes / 60) * 10) / 10));
    setSubjError('');
    setSubjectModalOpen(true);
  };

  const handleSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = subjName.trim();
    if (!trimmed) {
      setSubjError('Subject name is required.');
      return;
    }
    const parsedHours = Number(subjWeeklyGoalHours);
    if (!Number.isFinite(parsedHours) || parsedHours < 0 || parsedHours > 168) {
      setSubjError('Weekly goal must be between 0 and 168 hours.');
      return;
    }
    const weeklyGoalMinutes = Math.round(parsedHours * 60);

    if (editingSubject) {
      const ok = updateSubject(editingSubject.id, {
        name: trimmed,
        code: subjCode.trim(),
        color: subjColor,
        weeklyGoalMinutes,
      });
      if (ok) setSubjectModalOpen(false);
    } else {
      const created = addSubject({
        name: trimmed,
        code: subjCode.trim(),
        color: subjColor,
        weeklyGoalMinutes,
      });
      if (created) setSubjectModalOpen(false);
    }
  };

  // Session Modal Handlers
  const openAddSession = (defaultSubjectId?: string) => {
    setEditingSession(null);
    setSessSubjectId(defaultSubjectId ?? data.subjects[0]?.id ?? '');
    setSessHours('1');
    setSessMinutes('0');
    setSessDate(today);
    setSessNotes('');
    setSessError('');
    setSessionModalOpen(true);
  };

  const openEditSession = (session: StudySession) => {
    setEditingSession(session);
    setSessSubjectId(session.subjectId);
    setSessHours(String(Math.floor(session.durationMinutes / 60)));
    setSessMinutes(String(session.durationMinutes % 60));
    setSessDate(session.date);
    setSessNotes(session.notes);
    setSessError('');
    setSessionModalOpen(true);
  };

  const handleSessionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessSubjectId) {
      setSessError('Please select a subject.');
      return;
    }
    const h = Number(sessHours || 0);
    const m = Number(sessMinutes || 0);
    if (!Number.isInteger(h) || h < 0 || h > 24) {
      setSessError('Hours must be a whole number between 0 and 24.');
      return;
    }
    if (!Number.isInteger(m) || m < 0 || m > 59) {
      setSessError('Minutes must be a whole number between 0 and 59.');
      return;
    }
    const totalMinutes = h * 60 + m;
    if (totalMinutes <= 0) {
      setSessError('Study duration must be at least 1 minute.');
      return;
    }
    if (!sessDate) {
      setSessError('Date is required.');
      return;
    }

    if (editingSession) {
      const ok = updateStudySession(editingSession.id, {
        subjectId: sessSubjectId,
        durationMinutes: totalMinutes,
        date: sessDate,
        notes: sessNotes.trim(),
      });
      if (ok) setSessionModalOpen(false);
    } else {
      const ok = addStudySession({
        subjectId: sessSubjectId,
        durationMinutes: totalMinutes,
        date: sessDate,
        notes: sessNotes.trim(),
      });
      if (ok) setSessionModalOpen(false);
    }
  };

  // Daily Goal Modal Handlers
  const openGoalModal = () => {
    setGoalHours(String(Math.floor(dailyGoalMinutes / 60)));
    setGoalMins(String(dailyGoalMinutes % 60));
    setGoalError('');
    setGoalModalOpen(true);
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(goalHours || 0);
    const m = Number(goalMins || 0);
    if (!Number.isInteger(h) || h < 0 || h > 24 || !Number.isInteger(m) || m < 0 || m > 59) {
      setGoalError('Enter valid hours (0–24) and minutes (0–59).');
      return;
    }
    const total = h * 60 + m;
    if (total < 15 || total > 1440) {
      setGoalError('Daily study goal must be between 15 minutes and 24 hours.');
      return;
    }
    const ok = updateSettings({
      ...data.settings,
      dailyStudyGoalMinutes: total,
    });
    if (ok) setGoalModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Study Planner</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your subjects, daily study target, and logged focus sessions.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={openAddSubject}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-[#E8E4EF] hover:bg-violet-50 hover:text-violet-700 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Subject</span>
          </button>
          <button
            type="button"
            onClick={() => openAddSession()}
            disabled={data.subjects.length === 0}
            title={
              data.subjects.length === 0
                ? 'Add a subject first to log a study session'
                : 'Record a study session'
            }
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors shadow-sm ${
              data.subjects.length === 0
                ? 'bg-violet-300 cursor-not-allowed'
                : 'bg-violet-600 hover:bg-violet-700 shadow-violet-600/20 cursor-pointer'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Log Study Session</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-[#F4EEFF] to-[#EADFFF] rounded-2xl p-5 border border-[#D7C6FD] shadow-xs flex items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-violet-800 uppercase tracking-wide">
              Today&apos;s Study
            </span>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {formatDuration(todayMinutes)}
            </p>
            <button
              type="button"
              onClick={openGoalModal}
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900 cursor-pointer"
            >
              <Target className="w-3.5 h-3.5" />
              <span>Daily goal: {formatDuration(dailyGoalMinutes)} (Edit)</span>
            </button>
          </div>
          <ProgressRing
            percentage={dailyGoalPct}
            size={76}
            strokeWidth={8}
            color={dailyGoalPct >= 100 ? '#10B981' : '#7C3AED'}
            trackColor="#FFFFFF"
            label={`${dailyGoalPct}%`}
          />
        </div>

        <div className="bg-gradient-to-br from-[#ECFFF6] to-[#D6FAEA] rounded-2xl p-5 border border-[#B2EBD2] shadow-xs">
          <span className="text-xs font-bold text-teal-800 uppercase tracking-wide">
            Last 7 Days
          </span>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatDuration(weeklyStats.totalMinutes)}
          </p>
          <p className="text-xs text-teal-900/75 mt-1">
            Daily average: {formatDuration(weeklyStats.averagePerDay)} ({weeklyStats.activeDays}{' '}
            active day{weeklyStats.activeDays === 1 ? '' : 's'})
          </p>
        </div>

        <div className="bg-gradient-to-br from-[#EDF5FF] to-[#DCEBFF] rounded-2xl p-5 border border-[#BAD6FE] shadow-xs">
          <span className="text-xs font-bold text-sky-800 uppercase tracking-wide">
            Total Recorded
          </span>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatDuration(totalAllTimeMinutes)}
          </p>
          <p className="text-xs text-sky-900/75 mt-1">
            Across {data.studySessions.length} session{data.studySessions.length === 1 ? '' : 's'}{' '}
            and {data.subjects.length} subject{data.subjects.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Weekly Summary Chart + Subject Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white/95 rounded-2xl p-6 border border-[#CFE2FD] border-t-4 border-t-[#7DD3FC] shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Weekly Study Summary</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily minutes logged over the last 7 days
              </p>
            </div>
            <button
              type="button"
              onClick={openGoalModal}
              className="text-xs font-semibold text-violet-600 hover:text-violet-700 cursor-pointer"
            >
              Set Daily Goal
            </button>
          </div>
          <WeeklyStudyBarChart data={weeklyStats.daily} goalMinutes={dailyGoalMinutes} />
        </section>

        <section className="bg-white/95 rounded-2xl p-6 border border-[#DFD4FA] border-t-4 border-t-[#A78BFA] shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Subjects &amp; Progress</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Total study hours and progress toward weekly subject goals
              </p>
            </div>
            <button
              type="button"
              onClick={openAddSubject}
              className="text-xs font-semibold text-violet-600 hover:text-violet-700 cursor-pointer"
            >
              + New Subject
            </button>
          </div>

          {subjectBreakdown.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No subjects created yet"
              description="Add your courses or subjects first, then record study sessions against them."
              actionLabel="Add Subject"
              onAction={openAddSubject}
            />
          ) : (
            <div className="space-y-3.5">
              {subjectBreakdown.map(({ subject, minutes, progressPct }) => {
                const color = getSubjectColorMeta(subject.color);
                return (
                  <div
                    key={subject.id}
                    className={`p-3.5 rounded-xl border ${color.border} ${color.bg} space-y-2`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-3 h-3 rounded-full shrink-0 ${color.dot}`} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {subject.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {subject.code ? `${subject.code} · ` : ''}
                            Logged: {formatDuration(minutes)}
                            {subject.weeklyGoalMinutes > 0
                              ? ` / ${formatDuration(subject.weeklyGoalMinutes)} goal (${progressPct}%)`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openAddSession(subject.id)}
                          aria-label={`Log study session for ${subject.name}`}
                          title="Log session"
                          className="p-1.5 rounded-lg text-violet-600 hover:bg-violet-100 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditSubject(subject)}
                          aria-label={`Edit ${subject.name}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-violet-700 hover:bg-violet-50 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSubjectToDelete(subject)}
                          aria-label={`Delete ${subject.name}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="h-2 w-full rounded-full bg-white border border-[#EAE5F3] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${minutes > 0 ? Math.max(4, progressPct) : 0}%`,
                          backgroundColor: color.hex,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Study Sessions Log */}
      <section className="bg-white rounded-2xl p-6 border border-[#E8E4EF] shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Study Session History</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every session updates your daily, weekly, and subject statistics immediately
            </p>
          </div>
          {data.subjects.length > 0 && (
            <button
              type="button"
              onClick={() => openAddSession()}
              className="text-xs font-semibold text-violet-600 hover:text-violet-700 cursor-pointer"
            >
              + Log Session
            </button>
          )}
        </div>

        {sortedSessions.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No study sessions recorded"
            description={
              data.subjects.length === 0
                ? 'Add a subject above, then log your study hours and minutes.'
                : 'Record your first study session to see daily and weekly summaries.'
            }
            actionLabel={
              data.subjects.length === 0 ? 'Add Subject First' : 'Record Study Session'
            }
            onAction={
              data.subjects.length === 0 ? openAddSubject : () => openAddSession()
            }
          />
        ) : (
          <div className="divide-y divide-[#F2EFF8]">
            {sortedSessions.map((session) => {
              const subject = subjectMap.get(session.subjectId);
              const color = getSubjectColorMeta(subject?.color ?? 'violet');
              return (
                <div
                  key={session.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${color.dot}`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-slate-900">
                          {subject?.name ?? 'Deleted Subject'}
                        </span>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#F3EEFF] text-violet-700 tabular-nums">
                          {formatDuration(session.durationMinutes)}
                        </span>
                        <span className="text-xs text-slate-400">
                          {formatDisplayDate(session.date)}
                        </span>
                      </div>
                      {session.notes && (
                        <p className="text-xs text-slate-500 mt-1 break-words">
                          {session.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditSession(session)}
                      aria-label="Edit study session"
                      className="p-2 rounded-lg text-slate-500 hover:text-violet-700 hover:bg-violet-50 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSessionToDelete(session)}
                      aria-label="Delete study session"
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Subject Modal */}
      <Modal
        isOpen={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title={editingSubject ? 'Edit Subject' : 'Add Subject'}
      >
        <form onSubmit={handleSubjectSubmit} className="space-y-4">
          {subjError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {subjError}
            </div>
          )}

          <div>
            <label htmlFor="subj-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Subject Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="subj-name"
              type="text"
              value={subjName}
              onChange={(e) => {
                setSubjName(e.target.value);
                if (subjError) setSubjError('');
              }}
              placeholder="e.g., Operating Systems"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="subj-code" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Course Code (Optional)
              </label>
              <input
                id="subj-code"
                type="text"
                value={subjCode}
                onChange={(e) => setSubjCode(e.target.value)}
                placeholder="e.g., CS 302"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
            </div>

            <div>
              <label htmlFor="subj-goal" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Weekly Goal (Hours)
              </label>
              <input
                id="subj-goal"
                type="number"
                min="0"
                max="168"
                step="0.5"
                value={subjWeeklyGoalHours}
                onChange={(e) => setSubjWeeklyGoalHours(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">Accent Color</span>
            <div className="flex items-center gap-2.5 flex-wrap">
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSubjColor(c.id)}
                  aria-label={`Select ${c.label} color`}
                  className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-transform cursor-pointer ${
                    subjColor === c.id ? 'border-slate-900 scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setSubjectModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-xl cursor-pointer"
            >
              {editingSubject ? 'Save Subject' : 'Add Subject'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Study Session Modal */}
      <Modal
        isOpen={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        title={editingSession ? 'Edit Study Session' : 'Record Study Session'}
      >
        <form onSubmit={handleSessionSubmit} className="space-y-4">
          {sessError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {sessError}
            </div>
          )}

          <div>
            <label htmlFor="sess-subj" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Subject <span className="text-rose-500">*</span>
            </label>
            <select
              id="sess-subj"
              value={sessSubjectId}
              onChange={(e) => {
                setSessSubjectId(e.target.value);
                if (sessError) setSessError('');
              }}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            >
              <option value="">Select a subject...</option>
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="sess-hours" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Hours
              </label>
              <input
                id="sess-hours"
                type="number"
                min="0"
                max="24"
                value={sessHours}
                onChange={(e) => {
                  setSessHours(e.target.value);
                  if (sessError) setSessError('');
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
            </div>

            <div>
              <label htmlFor="sess-mins" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Minutes
              </label>
              <input
                id="sess-mins"
                type="number"
                min="0"
                max="59"
                value={sessMinutes}
                onChange={(e) => {
                  setSessMinutes(e.target.value);
                  if (sessError) setSessError('');
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sess-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Date <span className="text-rose-500">*</span>
            </label>
            <input
              id="sess-date"
              type="date"
              value={sessDate}
              onChange={(e) => setSessDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
          </div>

          <div>
            <label htmlFor="sess-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Session Notes (Optional)
            </label>
            <textarea
              id="sess-notes"
              rows={2}
              value={sessNotes}
              onChange={(e) => setSessNotes(e.target.value)}
              placeholder="What topics did you cover?"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setSessionModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-xl cursor-pointer"
            >
              {editingSession ? 'Save Changes' : 'Save Session'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Daily Study Goal Modal */}
      <Modal
        isOpen={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="Set Daily Study Goal"
        subtitle="Applies to your Dashboard and Study Planner progress rings."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleGoalSubmit} className="space-y-4">
          {goalError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {goalError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="goal-hours" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Hours
              </label>
              <input
                id="goal-hours"
                type="number"
                min="0"
                max="24"
                value={goalHours}
                onChange={(e) => {
                  setGoalHours(e.target.value);
                  if (goalError) setGoalError('');
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
            </div>
            <div>
              <label htmlFor="goal-mins" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Minutes
              </label>
              <input
                id="goal-mins"
                type="number"
                min="0"
                max="59"
                value={goalMins}
                onChange={(e) => {
                  setGoalMins(e.target.value);
                  if (goalError) setGoalError('');
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-xl cursor-pointer"
            >
              Save Goal
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Subject Confirm */}
      <ConfirmDialog
        isOpen={subjectToDelete !== null}
        onClose={() => setSubjectToDelete(null)}
        onConfirm={() => {
          if (subjectToDelete) deleteSubject(subjectToDelete.id);
        }}
        title="Delete Subject"
        message={
          subjectToDelete
            ? `Delete "${subjectToDelete.name}"? Any study sessions logged under this subject will also be removed, and linked tasks will be moved to General.`
            : ''
        }
        confirmLabel="Delete Subject"
      />

      {/* Delete Session Confirm */}
      <ConfirmDialog
        isOpen={sessionToDelete !== null}
        onClose={() => setSessionToDelete(null)}
        onConfirm={() => {
          if (sessionToDelete) deleteStudySession(sessionToDelete.id);
        }}
        title="Delete Study Session"
        message="Are you sure you want to remove this study session? Your daily and weekly totals will recalculate automatically."
        confirmLabel="Delete Session"
      />
    </div>
  );
}
