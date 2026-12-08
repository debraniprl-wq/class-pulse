export type Priority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'completed';

export interface Subject {
  id: string;
  name: string;
  code: string;
  color: string;
  weeklyGoalMinutes: number;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  dueDate: string; // YYYY-MM-DD
  priority: Priority;
  status: TaskStatus;
  createdAt: string;
  completedAt?: string;
}

export interface StudySession {
  id: string;
  subjectId: string;
  durationMinutes: number;
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  subjectName: string;
  totalClasses: number;
  attendedClasses: number;
  updatedAt: string;
}

export interface Exam {
  id: string;
  name: string;
  subject: string;
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt: string;
}

export interface UserSettings {
  displayName: string;
  dailyStudyGoalMinutes: number;
}

export interface AppData {
  version: number;
  tasks: Task[];
  subjects: Subject[];
  studySessions: StudySession[];
  attendance: AttendanceRecord[];
  exams: Exam[];
  settings: UserSettings;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
