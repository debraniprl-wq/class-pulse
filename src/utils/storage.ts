import type {
  AppData,
  AttendanceRecord,
  Exam,
  Priority,
  StudySession,
  Subject,
  Task,
  TaskStatus,
  UserSettings,
} from '../types';
import { getTodayDateString, parseLocalDate, toLocalDateString } from './date';

export const STORAGE_KEY = 'classpulse_app_data_v1';
export const CURRENT_DATA_VERSION = 1;

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function getDefaultSettings(): UserSettings {
  return {
    displayName: 'Student',
    dailyStudyGoalMinutes: 120,
  };
}

export function getEmptyAppData(): AppData {
  return {
    version: CURRENT_DATA_VERSION,
    tasks: [],
    subjects: [],
    studySessions: [],
    attendance: [],
    exams: [],
    settings: getDefaultSettings(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidDateStr(value: unknown): value is string {
  return typeof value === 'string' && parseLocalDate(value) !== null;
}

function sanitizePriority(value: unknown): Priority {
  if (value === 'low' || value === 'medium' || value === 'high') return value;
  return 'medium';
}

function sanitizeStatus(value: unknown): TaskStatus {
  if (value === 'completed' || value === 'pending') return value;
  return 'pending';
}

function sanitizeSubject(raw: unknown): Subject | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) return null;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id : createId('subj');
  const code = typeof raw.code === 'string' ? raw.code.trim() : '';
  const color = typeof raw.color === 'string' && raw.color.trim() ? raw.color : 'violet';
  const weeklyGoalMinutes =
    typeof raw.weeklyGoalMinutes === 'number' && Number.isFinite(raw.weeklyGoalMinutes)
      ? Math.max(0, Math.round(raw.weeklyGoalMinutes))
      : 300;
  const createdAt =
    typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();

  return {
    id,
    name: raw.name.trim(),
    code,
    color,
    weeklyGoalMinutes,
    createdAt,
  };
}

function sanitizeTask(raw: unknown): Task | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.title !== 'string' || raw.title.trim().length === 0) return null;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id : createId('task');
  const description = typeof raw.description === 'string' ? raw.description : '';
  const subjectId = typeof raw.subjectId === 'string' ? raw.subjectId : '';
  const dueDate = isValidDateStr(raw.dueDate) ? raw.dueDate : getTodayDateString();
  const priority = sanitizePriority(raw.priority);
  const status = sanitizeStatus(raw.status);
  const createdAt =
    typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();
  const completedAt =
    status === 'completed' && typeof raw.completedAt === 'string'
      ? raw.completedAt
      : undefined;

  return {
    id,
    title: raw.title.trim(),
    description,
    subjectId,
    dueDate,
    priority,
    status,
    createdAt,
    completedAt,
  };
}

function sanitizeStudySession(raw: unknown): StudySession | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.subjectId !== 'string' || raw.subjectId.trim().length === 0) return null;
  if (
    typeof raw.durationMinutes !== 'number' ||
    !Number.isFinite(raw.durationMinutes) ||
    raw.durationMinutes <= 0
  ) {
    return null;
  }
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id : createId('sess');
  const date = isValidDateStr(raw.date) ? raw.date : getTodayDateString();
  const notes = typeof raw.notes === 'string' ? raw.notes : '';
  const createdAt =
    typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();

  return {
    id,
    subjectId: raw.subjectId,
    durationMinutes: Math.round(raw.durationMinutes),
    date,
    notes,
    createdAt,
  };
}

function sanitizeAttendance(raw: unknown): AttendanceRecord | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.subjectName !== 'string' || raw.subjectName.trim().length === 0) return null;
  const totalRaw = Number(raw.totalClasses);
  const attendedRaw = Number(raw.attendedClasses);
  if (!Number.isFinite(totalRaw) || !Number.isFinite(attendedRaw)) return null;

  const totalClasses = Math.max(0, Math.floor(totalRaw));
  const attendedClasses = Math.max(0, Math.min(totalClasses, Math.floor(attendedRaw)));
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id : createId('att');
  const updatedAt =
    typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString();

  return {
    id,
    subjectName: raw.subjectName.trim(),
    totalClasses,
    attendedClasses,
    updatedAt,
  };
}

function sanitizeExam(raw: unknown): Exam | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) return null;
  if (typeof raw.subject !== 'string' || raw.subject.trim().length === 0) return null;
  if (!isValidDateStr(raw.date)) return null;

  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id : createId('exam');
  const notes = typeof raw.notes === 'string' ? raw.notes : '';
  const createdAt =
    typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();

  return {
    id,
    name: raw.name.trim(),
    subject: raw.subject.trim(),
    date: raw.date,
    notes,
    createdAt,
  };
}

function sanitizeSettings(raw: unknown): UserSettings {
  const defaults = getDefaultSettings();
  if (!isRecord(raw)) return defaults;
  const displayName =
    typeof raw.displayName === 'string' && raw.displayName.trim().length > 0
      ? raw.displayName.trim().slice(0, 60)
      : defaults.displayName;
  const goalRaw = Number(raw.dailyStudyGoalMinutes);
  const dailyStudyGoalMinutes =
    Number.isFinite(goalRaw) && goalRaw >= 15 && goalRaw <= 1440
      ? Math.round(goalRaw)
      : defaults.dailyStudyGoalMinutes;

  return {
    displayName,
    dailyStudyGoalMinutes,
  };
}

export function validateImportPayload(
  raw: unknown
): { ok: true; data: AppData } | { ok: false; error: string } {
  if (!isRecord(raw)) {
    return { ok: false, error: 'Invalid JSON format: expected an object at root.' };
  }

  const requiredArrays = ['tasks', 'subjects', 'studySessions', 'attendance', 'exams'] as const;
  for (const key of requiredArrays) {
    if (!Array.isArray(raw[key])) {
      return {
        ok: false,
        error: `Invalid ClassPulse backup: missing or invalid "${key}" array.`,
      };
    }
  }

  if (!isRecord(raw.settings)) {
    return {
      ok: false,
      error: 'Invalid ClassPulse backup: missing or invalid "settings" object.',
    };
  }

  const subjects: Subject[] = [];
  for (let i = 0; i < (raw.subjects as unknown[]).length; i++) {
    const item = sanitizeSubject((raw.subjects as unknown[])[i]);
    if (!item) {
      return { ok: false, error: `Invalid subject entry at index ${i}.` };
    }
    subjects.push(item);
  }

  const tasks: Task[] = [];
  for (let i = 0; i < (raw.tasks as unknown[]).length; i++) {
    const item = sanitizeTask((raw.tasks as unknown[])[i]);
    if (!item) {
      return { ok: false, error: `Invalid task entry at index ${i}.` };
    }
    tasks.push(item);
  }

  const studySessions: StudySession[] = [];
  for (let i = 0; i < (raw.studySessions as unknown[]).length; i++) {
    const item = sanitizeStudySession((raw.studySessions as unknown[])[i]);
    if (!item) {
      return { ok: false, error: `Invalid study session entry at index ${i}.` };
    }
    studySessions.push(item);
  }

  const attendance: AttendanceRecord[] = [];
  for (let i = 0; i < (raw.attendance as unknown[]).length; i++) {
    const item = sanitizeAttendance((raw.attendance as unknown[])[i]);
    if (!item) {
      return { ok: false, error: `Invalid attendance entry at index ${i}.` };
    }
    attendance.push(item);
  }

  const exams: Exam[] = [];
  for (let i = 0; i < (raw.exams as unknown[]).length; i++) {
    const item = sanitizeExam((raw.exams as unknown[])[i]);
    if (!item) {
      return { ok: false, error: `Invalid exam entry at index ${i}.` };
    }
    exams.push(item);
  }

  return {
    ok: true,
    data: {
      version: CURRENT_DATA_VERSION,
      subjects,
      tasks,
      studySessions,
      attendance,
      exams,
      settings: sanitizeSettings(raw.settings),
    },
  };
}

export function loadAppData(): { data: AppData; recoveredFromCorruption: boolean } {
  try {
    const rawText = window.localStorage.getItem(STORAGE_KEY);
    if (!rawText) {
      const starter = createOptionalSampleData();
      saveAppData(starter);
      return { data: starter, recoveredFromCorruption: false };
    }
    const parsed: unknown = JSON.parse(rawText);
    if (!isRecord(parsed)) {
      return { data: getEmptyAppData(), recoveredFromCorruption: true };
    }

    const subjects = Array.isArray(parsed.subjects)
      ? parsed.subjects.map(sanitizeSubject).filter((x): x is Subject => x !== null)
      : [];
    const tasks = Array.isArray(parsed.tasks)
      ? parsed.tasks.map(sanitizeTask).filter((x): x is Task => x !== null)
      : [];
    const studySessions = Array.isArray(parsed.studySessions)
      ? parsed.studySessions
          .map(sanitizeStudySession)
          .filter((x): x is StudySession => x !== null)
      : [];
    const attendance = Array.isArray(parsed.attendance)
      ? parsed.attendance
          .map(sanitizeAttendance)
          .filter((x): x is AttendanceRecord => x !== null)
      : [];
    const exams = Array.isArray(parsed.exams)
      ? parsed.exams.map(sanitizeExam).filter((x): x is Exam => x !== null)
      : [];
    const settings = sanitizeSettings(parsed.settings);

    return {
      data: {
        version: CURRENT_DATA_VERSION,
        subjects,
        tasks,
        studySessions,
        attendance,
        exams,
        settings,
      },
      recoveredFromCorruption: false,
    };
  } catch {
    return { data: getEmptyAppData(), recoveredFromCorruption: true };
  }
}

export function saveAppData(data: AppData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearAppStorage(): boolean {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function createOptionalSampleData(): AppData {
  const now = new Date();
  const offsetDay = (delta: number) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta);
    return toLocalDateString(d);
  };
  const iso = now.toISOString();

  const subj1: Subject = {
    id: 'sample_subj_cs',
    name: 'Data Structures & Algorithms',
    code: 'CS 201',
    color: 'violet',
    weeklyGoalMinutes: 360,
    createdAt: iso,
  };
  const subj2: Subject = {
    id: 'sample_subj_math',
    name: 'Linear Algebra',
    code: 'MATH 214',
    color: 'blue',
    weeklyGoalMinutes: 240,
    createdAt: iso,
  };
  const subj3: Subject = {
    id: 'sample_subj_phys',
    name: 'Applied Physics',
    code: 'PHY 108',
    color: 'teal',
    weeklyGoalMinutes: 180,
    createdAt: iso,
  };
  const subj4: Subject = {
    id: 'sample_subj_os',
    name: 'Operating Systems',
    code: 'CS 302',
    color: 'rose',
    weeklyGoalMinutes: 270,
    createdAt: iso,
  };
  const subj5: Subject = {
    id: 'sample_subj_eng',
    name: 'Technical Writing',
    code: 'ENG 105',
    color: 'amber',
    weeklyGoalMinutes: 150,
    createdAt: iso,
  };

  return {
    version: CURRENT_DATA_VERSION,
    subjects: [subj1, subj2, subj3, subj4, subj5],
    tasks: [
      {
        id: 'sample_task_1',
        title: 'Finish Binary Search Tree Lab',
        description: 'Implement AVL rotations and submit unit tests before midnight.',
        subjectId: subj1.id,
        dueDate: offsetDay(0),
        priority: 'high',
        status: 'pending',
        createdAt: iso,
      },
      {
        id: 'sample_task_2',
        title: 'Solve Eigenvalues Problem Set 4',
        description: 'Questions 1 to 8 from chapter 5.',
        subjectId: subj2.id,
        dueDate: offsetDay(0),
        priority: 'medium',
        status: 'completed',
        createdAt: iso,
        completedAt: iso,
      },
      {
        id: 'sample_task_3',
        title: 'Draft Executive Summary Outline',
        description: 'Prepare 1-page project proposal abstract for peer review.',
        subjectId: subj5.id,
        dueDate: offsetDay(0),
        priority: 'low',
        status: 'pending',
        createdAt: iso,
      },
      {
        id: 'sample_task_4',
        title: 'CPU Scheduling Simulator',
        description: 'Compare Round-Robin and Shortest Remaining Time First metrics.',
        subjectId: subj4.id,
        dueDate: offsetDay(1),
        priority: 'high',
        status: 'pending',
        createdAt: iso,
      },
      {
        id: 'sample_task_5',
        title: 'Review Wave Optics Lecture Notes',
        description: 'Summarize interference and diffraction formulas.',
        subjectId: subj3.id,
        dueDate: offsetDay(2),
        priority: 'low',
        status: 'pending',
        createdAt: iso,
      },
      {
        id: 'sample_task_6',
        title: 'Graph Traversal Practice Problems',
        description: 'BFS, DFS, and topological sort exercises.',
        subjectId: subj1.id,
        dueDate: offsetDay(4),
        priority: 'medium',
        status: 'pending',
        createdAt: iso,
      },
      {
        id: 'sample_task_7',
        title: 'Submit Lab Safety Worksheet',
        description: 'Signed laser and optics lab safety form.',
        subjectId: subj3.id,
        dueDate: offsetDay(-1),
        priority: 'low',
        status: 'completed',
        createdAt: iso,
        completedAt: iso,
      },
    ],
    studySessions: [
      {
        id: 'sample_sess_1',
        subjectId: subj1.id,
        durationMinutes: 90,
        date: offsetDay(0),
        notes: 'Tree traversal practice and time complexity proofs.',
        createdAt: iso,
      },
      {
        id: 'sample_sess_2',
        subjectId: subj4.id,
        durationMinutes: 45,
        date: offsetDay(0),
        notes: 'Process states and thread synchronization notes.',
        createdAt: iso,
      },
      {
        id: 'sample_sess_3',
        subjectId: subj2.id,
        durationMinutes: 120,
        date: offsetDay(-1),
        notes: 'Matrix diagonalization and orthogonal projections.',
        createdAt: iso,
      },
      {
        id: 'sample_sess_4',
        subjectId: subj3.id,
        durationMinutes: 75,
        date: offsetDay(-2),
        notes: 'Optics lab prep and diffraction equations.',
        createdAt: iso,
      },
      {
        id: 'sample_sess_5',
        subjectId: subj1.id,
        durationMinutes: 150,
        date: offsetDay(-3),
        notes: 'Dynamic programming patterns and memoization.',
        createdAt: iso,
      },
      {
        id: 'sample_sess_6',
        subjectId: subj5.id,
        durationMinutes: 60,
        date: offsetDay(-4),
        notes: 'Technical report structure and citations.',
        createdAt: iso,
      },
      {
        id: 'sample_sess_7',
        subjectId: subj4.id,
        durationMinutes: 95,
        date: offsetDay(-5),
        notes: 'Virtual memory paging & TLB walkthrough.',
        createdAt: iso,
      },
      {
        id: 'sample_sess_8',
        subjectId: subj2.id,
        durationMinutes: 165,
        date: offsetDay(-6),
        notes: 'Vector spaces and basis transformation problems.',
        createdAt: iso,
      },
    ],
    attendance: [
      {
        id: 'sample_att_1',
        subjectName: 'Data Structures & Algorithms',
        totalClasses: 24,
        attendedClasses: 21,
        updatedAt: iso,
      },
      {
        id: 'sample_att_2',
        subjectName: 'Linear Algebra',
        totalClasses: 20,
        attendedClasses: 14,
        updatedAt: iso,
      },
      {
        id: 'sample_att_3',
        subjectName: 'Applied Physics',
        totalClasses: 18,
        attendedClasses: 15,
        updatedAt: iso,
      },
      {
        id: 'sample_att_4',
        subjectName: 'Operating Systems',
        totalClasses: 22,
        attendedClasses: 16,
        updatedAt: iso,
      },
      {
        id: 'sample_att_5',
        subjectName: 'Technical Writing',
        totalClasses: 14,
        attendedClasses: 12,
        updatedAt: iso,
      },
    ],
    exams: [
      {
        id: 'sample_exam_1',
        name: 'Midterm Examination',
        subject: 'Data Structures & Algorithms',
        date: offsetDay(4),
        notes: 'Covers trees, heaps, and graph search.',
        createdAt: iso,
      },
      {
        id: 'sample_exam_2',
        name: 'Lab Practical: Wave Optics',
        subject: 'Applied Physics',
        date: offsetDay(6),
        notes: 'Physics Lab 2B · Bring lab manual.',
        createdAt: iso,
      },
      {
        id: 'sample_exam_3',
        name: 'Quiz 2: Vector Spaces',
        subject: 'Linear Algebra',
        date: offsetDay(12),
        notes: 'Room 302B · Scientific calculator allowed.',
        createdAt: iso,
      },
      {
        id: 'sample_exam_4',
        name: 'Quiz 1: Complexity Basics',
        subject: 'Data Structures & Algorithms',
        date: offsetDay(-5),
        notes: 'Asymptotic notation and recurrences.',
        createdAt: iso,
      },
    ],
    settings: {
      displayName: 'Alex',
      dailyStudyGoalMinutes: 150,
    },
  };
}
