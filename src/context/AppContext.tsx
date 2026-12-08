import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  AppData,
  AttendanceRecord,
  Exam,
  StudySession,
  Subject,
  Task,
  ToastMessage,
  UserSettings,
} from '../types';
import {
  clearAppStorage,
  createId,
  createOptionalSampleData,
  getEmptyAppData,
  loadAppData,
  saveAppData,
  validateImportPayload,
} from '../utils/storage';

interface AppContextValue {
  data: AppData;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (type: ToastMessage['type'], message: string) => void;

  // Global search
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;

  // Tasks
  addTask: (input: Omit<Task, 'id' | 'createdAt' | 'completedAt'>) => boolean;
  updateTask: (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => boolean;
  deleteTask: (id: string) => boolean;
  toggleTaskStatus: (id: string) => boolean;

  // Subjects
  addSubject: (input: Omit<Subject, 'id' | 'createdAt'>) => Subject | null;
  updateSubject: (id: string, updates: Partial<Omit<Subject, 'id' | 'createdAt'>>) => boolean;
  deleteSubject: (id: string) => boolean;

  // Study Sessions
  addStudySession: (input: Omit<StudySession, 'id' | 'createdAt'>) => boolean;
  updateStudySession: (
    id: string,
    updates: Partial<Omit<StudySession, 'id' | 'createdAt'>>
  ) => boolean;
  deleteStudySession: (id: string) => boolean;

  // Attendance
  addAttendance: (input: Omit<AttendanceRecord, 'id' | 'updatedAt'>) => boolean;
  updateAttendance: (
    id: string,
    updates: Partial<Omit<AttendanceRecord, 'id' | 'updatedAt'>>
  ) => boolean;
  deleteAttendance: (id: string) => boolean;

  // Exams
  addExam: (input: Omit<Exam, 'id' | 'createdAt'>) => boolean;
  updateExam: (id: string, updates: Partial<Omit<Exam, 'id' | 'createdAt'>>) => boolean;
  deleteExam: (id: string) => boolean;

  // Settings & Storage
  updateSettings: (updates: UserSettings) => boolean;
  importAppData: (rawJson: unknown) => { ok: true } | { ok: false; error: string };
  clearAllData: () => boolean;
  loadSampleData: () => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initialRef = useRef<{ data: AppData; recovered: boolean } | null>(null);
  if (!initialRef.current) {
    const loaded = loadAppData();
    initialRef.current = { data: loaded.data, recovered: loaded.recoveredFromCorruption };
  }

  const [data, setData] = useState<AppData>(initialRef.current.data);
  const dataRef = useRef<AppData>(initialRef.current.data);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    if (initialRef.current?.recovered) {
      notify('error', 'Saved storage was corrupted and safely reset to prevent crashes.');
      saveAppData(initialRef.current.data);
      initialRef.current.recovered = false;
    }
  }, [notify]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'classpulse_app_data_v1') {
        const reloaded = loadAppData();
        dataRef.current = reloaded.data;
        setData(reloaded.data);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const commit = useCallback(
    (buildNext: (current: AppData) => AppData, successMessage?: string): boolean => {
      const next = buildNext(dataRef.current);
      const saved = saveAppData(next);
      if (!saved) {
        notify('error', 'Failed to save changes to LocalStorage.');
        return false;
      }
      dataRef.current = next;
      setData(next);
      if (successMessage) {
        notify('success', successMessage);
      }
      return true;
    },
    [notify]
  );

  // Tasks
  const addTask = useCallback(
    (input: Omit<Task, 'id' | 'createdAt' | 'completedAt'>) => {
      const task: Task = {
        ...input,
        id: createId('task'),
        createdAt: new Date().toISOString(),
        completedAt: input.status === 'completed' ? new Date().toISOString() : undefined,
      };
      return commit((curr) => ({ ...curr, tasks: [task, ...curr.tasks] }), 'Task added');
    },
    [commit]
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => {
      return commit(
        (curr) => ({
          ...curr,
          tasks: curr.tasks.map((t) => {
            if (t.id !== id) return t;
            const nextStatus = updates.status ?? t.status;
            return {
              ...t,
              ...updates,
              completedAt:
                nextStatus === 'completed'
                  ? t.completedAt ?? new Date().toISOString()
                  : undefined,
            };
          }),
        }),
        'Task updated'
      );
    },
    [commit]
  );

  const deleteTask = useCallback(
    (id: string) => {
      return commit(
        (curr) => ({ ...curr, tasks: curr.tasks.filter((t) => t.id !== id) }),
        'Task deleted'
      );
    },
    [commit]
  );

  const toggleTaskStatus = useCallback(
    (id: string) => {
      return commit((curr) => ({
        ...curr,
        tasks: curr.tasks.map((t) => {
          if (t.id !== id) return t;
          const nextStatus = t.status === 'completed' ? 'pending' : 'completed';
          return {
            ...t,
            status: nextStatus,
            completedAt: nextStatus === 'completed' ? new Date().toISOString() : undefined,
          };
        }),
      }));
    },
    [commit]
  );

  // Subjects
  const addSubject = useCallback(
    (input: Omit<Subject, 'id' | 'createdAt'>): Subject | null => {
      const subject: Subject = {
        ...input,
        id: createId('subj'),
        createdAt: new Date().toISOString(),
      };
      const ok = commit(
        (curr) => ({ ...curr, subjects: [...curr.subjects, subject] }),
        'Subject added'
      );
      return ok ? subject : null;
    },
    [commit]
  );

  const updateSubject = useCallback(
    (id: string, updates: Partial<Omit<Subject, 'id' | 'createdAt'>>) => {
      return commit(
        (curr) => ({
          ...curr,
          subjects: curr.subjects.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        }),
        'Subject updated'
      );
    },
    [commit]
  );

  const deleteSubject = useCallback(
    (id: string) => {
      return commit(
        (curr) => ({
          ...curr,
          subjects: curr.subjects.filter((s) => s.id !== id),
          studySessions: curr.studySessions.filter((sess) => sess.subjectId !== id),
          tasks: curr.tasks.map((t) => (t.subjectId === id ? { ...t, subjectId: '' } : t)),
        }),
        'Subject deleted'
      );
    },
    [commit]
  );

  // Study Sessions
  const addStudySession = useCallback(
    (input: Omit<StudySession, 'id' | 'createdAt'>) => {
      const session: StudySession = {
        ...input,
        id: createId('sess'),
        createdAt: new Date().toISOString(),
      };
      return commit(
        (curr) => ({ ...curr, studySessions: [session, ...curr.studySessions] }),
        'Study session recorded'
      );
    },
    [commit]
  );

  const updateStudySession = useCallback(
    (id: string, updates: Partial<Omit<StudySession, 'id' | 'createdAt'>>) => {
      return commit(
        (curr) => ({
          ...curr,
          studySessions: curr.studySessions.map((s) =>
            s.id === id ? { ...s, ...updates } : s
          ),
        }),
        'Study session updated'
      );
    },
    [commit]
  );

  const deleteStudySession = useCallback(
    (id: string) => {
      return commit(
        (curr) => ({
          ...curr,
          studySessions: curr.studySessions.filter((s) => s.id !== id),
        }),
        'Study session deleted'
      );
    },
    [commit]
  );

  // Attendance
  const addAttendance = useCallback(
    (input: Omit<AttendanceRecord, 'id' | 'updatedAt'>) => {
      const total = Math.max(0, Math.floor(input.totalClasses));
      const attended = Math.max(0, Math.min(total, Math.floor(input.attendedClasses)));
      const record: AttendanceRecord = {
        id: createId('att'),
        subjectName: input.subjectName.trim(),
        totalClasses: total,
        attendedClasses: attended,
        updatedAt: new Date().toISOString(),
      };
      return commit(
        (curr) => ({ ...curr, attendance: [...curr.attendance, record] }),
        'Attendance record added'
      );
    },
    [commit]
  );

  const updateAttendance = useCallback(
    (id: string, updates: Partial<Omit<AttendanceRecord, 'id' | 'updatedAt'>>) => {
      return commit(
        (curr) => ({
          ...curr,
          attendance: curr.attendance.map((r) => {
            if (r.id !== id) return r;
            const total = Math.max(0, Math.floor(updates.totalClasses ?? r.totalClasses));
            const attended = Math.max(
              0,
              Math.min(total, Math.floor(updates.attendedClasses ?? r.attendedClasses))
            );
            return {
              ...r,
              subjectName: (updates.subjectName ?? r.subjectName).trim(),
              totalClasses: total,
              attendedClasses: attended,
              updatedAt: new Date().toISOString(),
            };
          }),
        }),
        'Attendance updated'
      );
    },
    [commit]
  );

  const deleteAttendance = useCallback(
    (id: string) => {
      return commit(
        (curr) => ({
          ...curr,
          attendance: curr.attendance.filter((r) => r.id !== id),
        }),
        'Attendance record deleted'
      );
    },
    [commit]
  );

  // Exams
  const addExam = useCallback(
    (input: Omit<Exam, 'id' | 'createdAt'>) => {
      const exam: Exam = {
        ...input,
        id: createId('exam'),
        createdAt: new Date().toISOString(),
      };
      return commit((curr) => ({ ...curr, exams: [...curr.exams, exam] }), 'Exam added');
    },
    [commit]
  );

  const updateExam = useCallback(
    (id: string, updates: Partial<Omit<Exam, 'id' | 'createdAt'>>) => {
      return commit(
        (curr) => ({
          ...curr,
          exams: curr.exams.map((e) => (e.id === id ? { ...e, ...updates } : e)),
        }),
        'Exam updated'
      );
    },
    [commit]
  );

  const deleteExam = useCallback(
    (id: string) => {
      return commit(
        (curr) => ({ ...curr, exams: curr.exams.filter((e) => e.id !== id) }),
        'Exam deleted'
      );
    },
    [commit]
  );

  // Settings & Data Management
  const updateSettings = useCallback(
    (updates: UserSettings) => {
      return commit(
        (curr) => ({
          ...curr,
          settings: {
            displayName: updates.displayName.trim() || 'Student',
            dailyStudyGoalMinutes: Math.max(15, Math.min(1440, Math.round(updates.dailyStudyGoalMinutes))),
          },
        }),
        'Settings saved'
      );
    },
    [commit]
  );

  const importAppData = useCallback(
    (rawJson: unknown): { ok: true } | { ok: false; error: string } => {
      const result = validateImportPayload(rawJson);
      if (!result.ok) {
        notify('error', result.error);
        return result;
      }
      const saved = saveAppData(result.data);
      if (!saved) {
        const error = 'Unable to write imported data to LocalStorage.';
        notify('error', error);
        return { ok: false, error };
      }
      dataRef.current = result.data;
      setData(result.data);
      notify('success', 'Data imported and restored successfully');
      return { ok: true };
    },
    [notify]
  );

  const clearAllData = useCallback(() => {
    const cleared = clearAppStorage();
    if (!cleared) {
      notify('error', 'Failed to clear LocalStorage.');
      return false;
    }
    const empty = getEmptyAppData();
    saveAppData(empty);
    dataRef.current = empty;
    setData(empty);
    notify('info', 'All application data has been cleared');
    return true;
  }, [notify]);

  const loadSampleData = useCallback(() => {
    const sample = createOptionalSampleData();
    const saved = saveAppData(sample);
    if (!saved) {
      notify('error', 'Failed to save sample data.');
      return false;
    }
    dataRef.current = sample;
    setData(sample);
    notify('success', 'Sample data loaded');
    return true;
  }, [notify]);

  return (
    <AppContext.Provider
      value={{
        data,
        toasts,
        dismissToast,
        notify,
        isSearchOpen,
        setIsSearchOpen,
        addTask,
        updateTask,
        deleteTask,
        toggleTaskStatus,
        addSubject,
        updateSubject,
        deleteSubject,
        addStudySession,
        updateStudySession,
        deleteStudySession,
        addAttendance,
        updateAttendance,
        deleteAttendance,
        addExam,
        updateExam,
        deleteExam,
        updateSettings,
        importAppData,
        clearAllData,
        loadSampleData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppData must be used within AppProvider');
  }
  return ctx;
}
