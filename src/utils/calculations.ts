import type { AttendanceRecord, Priority, StudySession, Subject, Task } from '../types';
import { getLastNDays, getTodayDateString } from './date';

export const SUBJECT_COLORS = [
  { id: 'violet', label: 'Soft Lavender', hex: '#8B5CF6', bg: 'bg-[#F3EEFF]', text: 'text-violet-700', border: 'border-[#E2D6FE]', dot: 'bg-violet-400' },
  { id: 'blue', label: 'Pastel Sky', hex: '#60A5FA', bg: 'bg-[#EEF6FF]', text: 'text-sky-700', border: 'border-[#D3E6FE]', dot: 'bg-sky-400' },
  { id: 'indigo', label: 'Periwinkle', hex: '#818CF8', bg: 'bg-[#F0F2FF]', text: 'text-indigo-700', border: 'border-[#DCE0FE]', dot: 'bg-indigo-400' },
  { id: 'teal', label: 'Pastel Mint', hex: '#2DD4BF', bg: 'bg-[#ECFDF9]', text: 'text-teal-700', border: 'border-[#C6F6EA]', dot: 'bg-teal-400' },
  { id: 'rose', label: 'Pastel Coral', hex: '#FB7185', bg: 'bg-[#FFF1F3]', text: 'text-rose-700', border: 'border-[#FFD9DF]', dot: 'bg-rose-400' },
  { id: 'amber', label: 'Pastel Peach', hex: '#FBBF24', bg: 'bg-[#FFF8EB]', text: 'text-amber-700', border: 'border-[#FDE8BD]', dot: 'bg-amber-400' },
] as const;

export function getSubjectColorMeta(colorId: string) {
  return SUBJECT_COLORS.find((c) => c.id === colorId) ?? SUBJECT_COLORS[0];
}

export function formatDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function calculateAttendancePercentage(attended: number, total: number): number {
  if (!Number.isFinite(attended) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const clampedAttended = Math.max(0, Math.min(attended, total));
  return (clampedAttended / total) * 100;
}

export function calculateClassesNeededFor75(attended: number, total: number): number {
  if (!Number.isFinite(attended) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const safeAttended = Math.max(0, Math.min(attended, total));
  const pct = (safeAttended / total) * 100;
  if (pct >= 75) {
    return 0;
  }
  // Solve (attended + x) / (total + x) >= 0.75 => x >= 3 * total - 4 * attended
  return Math.max(0, Math.ceil(3 * total - 4 * safeAttended));
}

export function getAttendanceStatus(attended: number, total: number): 'no-classes' | 'safe' | 'below' {
  if (total <= 0) return 'no-classes';
  return calculateAttendancePercentage(attended, total) >= 75 ? 'safe' : 'below';
}

export function calculateAverageAttendance(records: AttendanceRecord[]): number | null {
  const valid = records.filter((r) => r.totalClasses > 0);
  if (valid.length === 0) return null;
  const sum = valid.reduce(
    (acc, r) => acc + calculateAttendancePercentage(r.attendedClasses, r.totalClasses),
    0
  );
  return sum / valid.length;
}

export function getStudyMinutesForDate(sessions: StudySession[], dateStr: string): number {
  return sessions
    .filter((s) => s.date === dateStr)
    .reduce((acc, s) => acc + s.durationMinutes, 0);
}

export function getTotalStudyMinutes(sessions: StudySession[]): number {
  return sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
}

export function getSubjectStudyMinutes(sessions: StudySession[], subjectId: string): number {
  return sessions
    .filter((s) => s.subjectId === subjectId)
    .reduce((acc, s) => acc + s.durationMinutes, 0);
}

export function getWeeklyStudyStats(sessions: StudySession[]) {
  const days = getLastNDays(7);
  const daily = days.map((d) => ({
    ...d,
    minutes: getStudyMinutesForDate(sessions, d.date),
  }));
  const totalMinutes = daily.reduce((acc, d) => acc + d.minutes, 0);
  const activeDays = daily.filter((d) => d.minutes > 0).length;
  return {
    daily,
    totalMinutes,
    averagePerDay: Math.round(totalMinutes / 7),
    activeDays,
  };
}

export function getSubjectBreakdown(subjects: Subject[], sessions: StudySession[]) {
  const totalMinutes = getTotalStudyMinutes(sessions);
  return subjects
    .map((subject) => {
      const minutes = getSubjectStudyMinutes(sessions, subject.id);
      const goal = Math.max(0, subject.weeklyGoalMinutes);
      const progressPct = goal > 0 ? Math.min(100, Math.round((minutes / goal) * 100)) : 0;
      const sharePct = totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0;
      return {
        subject,
        minutes,
        progressPct,
        sharePct,
      };
    })
    .sort((a, b) => b.minutes - a.minutes);
}

export const PRIORITY_WEIGHT: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export type TaskSortOption = 'date-asc' | 'date-desc' | 'priority-desc' | 'priority-asc';
export type TaskFilterOption = 'all' | 'pending' | 'completed';

export function filterAndSortTasks(
  tasks: Task[],
  options: {
    search: string;
    filter: TaskFilterOption;
    sort: TaskSortOption;
  }
): Task[] {
  const q = options.search.trim().toLowerCase();
  const filtered = tasks.filter((task) => {
    if (options.filter !== 'all' && task.status !== options.filter) {
      return false;
    }
    if (!q) return true;
    return (
      task.title.toLowerCase().includes(q) ||
      task.description.toLowerCase().includes(q)
    );
  });

  return [...filtered].sort((a, b) => {
    switch (options.sort) {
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
}

export function getTodaysTasks(tasks: Task[]): Task[] {
  const today = getTodayDateString();
  return tasks
    .filter((t) => t.dueDate === today)
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
      return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    });
}
