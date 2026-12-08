import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MinusCircle,
  Pencil,
  Plus,
  PlusCircle,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useAppData } from '../context/AppContext';
import type { AttendanceRecord } from '../types';
import {
  calculateAttendancePercentage,
  calculateAverageAttendance,
  calculateClassesNeededFor75,
  getAttendanceStatus,
} from '../utils/calculations';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';

export function AttendancePage() {
  const { data, addAttendance, updateAttendance, deleteAttendance } = useAppData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [totalClasses, setTotalClasses] = useState('0');
  const [attendedClasses, setAttendedClasses] = useState('0');
  const [formError, setFormError] = useState('');

  const [recordToDelete, setRecordToDelete] = useState<AttendanceRecord | null>(null);

  const summary = useMemo(() => {
    const avg = calculateAverageAttendance(data.attendance);
    let safeCount = 0;
    let belowCount = 0;
    for (const r of data.attendance) {
      const status = getAttendanceStatus(r.attendedClasses, r.totalClasses);
      if (status === 'safe') safeCount++;
      else if (status === 'below') belowCount++;
    }
    return {
      totalSubjects: data.attendance.length,
      avg,
      safeCount,
      belowCount,
    };
  }, [data.attendance]);

  const openAddModal = () => {
    setEditingRecord(null);
    setSubjectName('');
    setTotalClasses('0');
    setAttendedClasses('0');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (record: AttendanceRecord) => {
    setEditingRecord(record);
    setSubjectName(record.subjectName);
    setTotalClasses(String(record.totalClasses));
    setAttendedClasses(String(record.attendedClasses));
    setFormError('');
    setModalOpen(true);
  };

  const previewMath = useMemo(() => {
    const total = Number(totalClasses);
    const attended = Number(attendedClasses);
    if (
      !Number.isInteger(total) ||
      !Number.isInteger(attended) ||
      total < 0 ||
      attended < 0 ||
      attended > total
    ) {
      return null;
    }
    const pct = calculateAttendancePercentage(attended, total);
    const status = getAttendanceStatus(attended, total);
    const needed = calculateClassesNeededFor75(attended, total);
    return { pct, status, needed };
  }, [totalClasses, attendedClasses]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = subjectName.trim();
    if (!trimmed) {
      setFormError('Subject name is required.');
      return;
    }
    const total = Number(totalClasses);
    const attended = Number(attendedClasses);

    if (!Number.isInteger(total) || total < 0) {
      setFormError('Total classes must be a whole number (0 or greater).');
      return;
    }
    if (!Number.isInteger(attended) || attended < 0) {
      setFormError('Attended classes must be a whole number (0 or greater).');
      return;
    }
    if (attended > total) {
      setFormError('Attended classes cannot exceed total classes.');
      return;
    }

    if (editingRecord) {
      const ok = updateAttendance(editingRecord.id, {
        subjectName: trimmed,
        totalClasses: total,
        attendedClasses: attended,
      });
      if (ok) setModalOpen(false);
    } else {
      const ok = addAttendance({
        subjectName: trimmed,
        totalClasses: total,
        attendedClasses: attended,
      });
      if (ok) setModalOpen(false);
    }
  };

  const handleMarkAttended = (record: AttendanceRecord) => {
    updateAttendance(record.id, {
      totalClasses: record.totalClasses + 1,
      attendedClasses: record.attendedClasses + 1,
    });
  };

  const handleMarkMissed = (record: AttendanceRecord) => {
    updateAttendance(record.id, {
      totalClasses: record.totalClasses + 1,
      attendedClasses: record.attendedClasses,
    });
  };

  const unusedStudySubjects = useMemo(() => {
    const existing = new Set(
      data.attendance.map((a) => a.subjectName.trim().toLowerCase())
    );
    return data.subjects.filter(
      (s) => !existing.has(s.name.trim().toLowerCase())
    );
  }, [data.attendance, data.subjects]);

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Attendance Calculator
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track class attendance percentages and see exact consecutive classes needed to stay at or above 75%.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 transition-colors shadow-sm shadow-violet-600/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Subject</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-[#F4EEFF] to-[#EADFFF] rounded-2xl p-5 border border-[#D7C6FD] shadow-xs">
          <span className="text-xs font-bold text-violet-800 uppercase tracking-wide">
            Average Attendance
          </span>
          <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {summary.avg === null ? '—' : `${summary.avg.toFixed(1)}%`}
          </p>
          <p className="text-xs text-violet-900/75 mt-1">
            {summary.avg === null
              ? 'No classes recorded yet'
              : `Across ${summary.totalSubjects} subject${summary.totalSubjects === 1 ? '' : 's'}`}
          </p>
        </div>

        <div className="bg-gradient-to-br from-[#ECFFF6] to-[#D6FAEA] rounded-2xl p-5 border border-[#B2EBD2] shadow-xs">
          <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide">
            Safe Subjects (≥ 75%)
          </span>
          <p className="text-3xl font-bold text-emerald-700 mt-2 tabular-nums">
            {summary.safeCount}
          </p>
          <p className="text-xs text-emerald-900/75 mt-1">Meeting minimum requirement</p>
        </div>

        <div className="bg-gradient-to-br from-[#FFF0F4] to-[#FFE0EA] rounded-2xl p-5 border border-[#FCC2D5] shadow-xs">
          <span className="text-xs font-bold text-rose-800 uppercase tracking-wide">
            Below 75%
          </span>
          <p className="text-3xl font-bold text-rose-700 mt-2 tabular-nums">
            {summary.belowCount}
          </p>
          <p className="text-xs text-rose-900/75 mt-1">Needs consecutive classes</p>
        </div>
      </div>

      {/* Attendance Cards */}
      {data.attendance.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No attendance records yet"
          description="Add your subjects with total and attended classes to calculate percentages and recovery targets."
          actionLabel="Add First Subject"
          onAction={openAddModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.attendance.map((record) => {
            const pct = calculateAttendancePercentage(
              record.attendedClasses,
              record.totalClasses
            );
            const status = getAttendanceStatus(
              record.attendedClasses,
              record.totalClasses
            );
            const needed = calculateClassesNeededFor75(
              record.attendedClasses,
              record.totalClasses
            );

            return (
              <article
                key={record.id}
                className={`bg-white/95 rounded-2xl p-5 border border-t-4 shadow-xs flex flex-col justify-between gap-4 ${
                  status === 'below'
                    ? 'border-[#FCC2D5] border-t-[#FB7185]'
                    : status === 'safe'
                      ? 'border-[#B6ECD4] border-t-[#34D399]'
                      : 'border-[#DFD4FA] border-t-[#A78BFA]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-slate-900 truncate">
                      {record.subjectName}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Attended <strong className="text-slate-700">{record.attendedClasses}</strong> of{' '}
                      <strong className="text-slate-700">{record.totalClasses}</strong> classes
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(record)}
                      aria-label={`Edit attendance for ${record.subjectName}`}
                      className="p-2 rounded-lg text-slate-500 hover:text-violet-700 hover:bg-violet-50 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecordToDelete(record)}
                      aria-label={`Delete attendance for ${record.subjectName}`}
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Percentage & Progress Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-slate-900 tabular-nums">
                      {record.totalClasses === 0 ? '0.0%' : `${pct.toFixed(1)}%`}
                    </span>

                    {status === 'no-classes' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                        No Classes Yet
                      </span>
                    )}
                    {status === 'safe' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Safe (≥ 75%)</span>
                      </span>
                    )}
                    {status === 'below' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Below 75%</span>
                      </span>
                    )}
                  </div>

                  {/* 75% marker progress bar */}
                  <div className="relative h-3 w-full rounded-full bg-[#F2EFF8] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        status === 'below'
                          ? 'bg-rose-500'
                          : status === 'safe'
                            ? 'bg-emerald-500'
                            : 'bg-slate-300'
                      }`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-700/40"
                      style={{ left: '75%' }}
                      title="75% threshold"
                    />
                  </div>
                </div>

                {/* Target Calculation + Quick Actions */}
                <div className="pt-3 border-t border-[#F2EFF8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs font-medium text-slate-600">
                    {status === 'no-classes' ? (
                      'Record your first class to compute attendance.'
                    ) : status === 'safe' ? (
                      <span className="text-emerald-700">
                        On track — no extra classes needed for 75%.
                      </span>
                    ) : (
                      <span className="text-rose-700 font-semibold">
                        Attend {needed} consecutive class{needed === 1 ? '' : 'es'} to reach 75%
                      </span>
                    )}
                  </p>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMarkAttended(record)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/70 transition-colors cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Attended</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMarkMissed(record)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/70 transition-colors cursor-pointer"
                    >
                      <MinusCircle className="w-3.5 h-3.5" />
                      <span>Missed</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Attendance Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRecord ? 'Edit Attendance Record' : 'Add Attendance Subject'}
        subtitle="Attended classes cannot exceed total classes."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="att-subject" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Subject Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="att-subject"
              type="text"
              value={subjectName}
              onChange={(e) => {
                setSubjectName(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="e.g., Computer Networks"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
            {!editingRecord && unusedStudySubjects.length > 0 && (
              <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-slate-400">Quick fill:</span>
                {unusedStudySubjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSubjectName(s.name)}
                    className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 hover:bg-violet-100 cursor-pointer"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="att-attended" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Attended Classes <span className="text-rose-500">*</span>
              </label>
              <input
                id="att-attended"
                type="number"
                min="0"
                step="1"
                value={attendedClasses}
                onChange={(e) => {
                  setAttendedClasses(e.target.value);
                  if (formError) setFormError('');
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
            </div>

            <div>
              <label htmlFor="att-total" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Total Classes <span className="text-rose-500">*</span>
              </label>
              <input
                id="att-total"
                type="number"
                min="0"
                step="1"
                value={totalClasses}
                onChange={(e) => {
                  setTotalClasses(e.target.value);
                  if (formError) setFormError('');
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E8E4EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
            </div>
          </div>

          {previewMath ? (
            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E4EF] text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Calculated Percentage:</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {previewMath.pct.toFixed(1)}%
                </span>
              </div>
              {previewMath.status === 'below' && (
                <p className="text-rose-700 font-medium">
                  Needs {previewMath.needed} consecutive class{previewMath.needed === 1 ? '' : 'es'} to reach 75%.
                </p>
              )}
              {previewMath.status === 'safe' && (
                <p className="text-emerald-700 font-medium">Status: Safe (≥ 75%)</p>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              Enter valid non-negative integers where attended ≤ total.
            </div>
          )}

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
              {editingRecord ? 'Save Changes' : 'Add Record'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={recordToDelete !== null}
        onClose={() => setRecordToDelete(null)}
        onConfirm={() => {
          if (recordToDelete) deleteAttendance(recordToDelete.id);
        }}
        title="Delete Attendance Record"
        message={
          recordToDelete
            ? `Are you sure you want to delete attendance tracking for "${recordToDelete.subjectName}"?`
            : ''
        }
        confirmLabel="Delete Record"
      />
    </div>
  );
}
