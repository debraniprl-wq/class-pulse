import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAttendancePercentage,
  calculateAverageAttendance,
  calculateClassesNeededFor75,
  filterAndSortTasks,
  formatDuration,
  getAttendanceStatus,
  getStudyMinutesForDate,
  getSubjectBreakdown,
  getWeeklyStudyStats,
} from '../src/utils/calculations.ts';
import {
  getDaysRemaining,
  parseLocalDate,
  toLocalDateString,
} from '../src/utils/date.ts';
import {
  createOptionalSampleData,
  getEmptyAppData,
  loadAppData,
  saveAppData,
  STORAGE_KEY,
  validateImportPayload,
} from '../src/utils/storage.ts';

// Minimal localStorage mock for Node environment
function installMockStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  const localStorageMock = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };
  (globalThis as unknown as { window: { localStorage: typeof localStorageMock } }).window = {
    localStorage: localStorageMock,
  };
  return store;
}

test('Attendance calculations are mathematically accurate and handle zero safely', () => {
  assert.equal(calculateAttendancePercentage(0, 0), 0);
  assert.equal(getAttendanceStatus(0, 0), 'no-classes');
  assert.equal(calculateClassesNeededFor75(0, 0), 0);

  assert.equal(calculateAttendancePercentage(7, 10), 70);
  assert.equal(getAttendanceStatus(7, 10), 'below');
  assert.equal(calculateClassesNeededFor75(7, 10), 2); // (7+2)/(10+2) = 9/12 = 75%

  assert.equal(calculateAttendancePercentage(8, 11).toFixed(2), '72.73');
  assert.equal(calculateClassesNeededFor75(8, 11), 1); // 9/12 = 75%

  assert.equal(calculateAttendancePercentage(9, 12), 75);
  assert.equal(getAttendanceStatus(9, 12), 'safe');
  assert.equal(calculateClassesNeededFor75(9, 12), 0);

  assert.equal(calculateClassesNeededFor75(0, 1), 3); // (0+3)/(1+3) = 3/4 = 75%
  assert.equal(calculateClassesNeededFor75(2, 3), 1); // 3/4 = 75%

  // Clamping safety if attended > total ever occurs
  assert.equal(calculateAttendancePercentage(15, 10), 100);
});

test('Average attendance ignores 0-total-class subjects and computes mean', () => {
  const avg = calculateAverageAttendance([
    { id: '1', subjectName: 'OS', totalClasses: 10, attendedClasses: 8, updatedAt: '' },
    { id: '2', subjectName: 'Math', totalClasses: 20, attendedClasses: 14, updatedAt: '' },
    { id: '3', subjectName: 'Lab', totalClasses: 0, attendedClasses: 0, updatedAt: '' },
  ]);
  // (80 + 70) / 2 = 75
  assert.equal(avg, 75);
  assert.equal(
    calculateAverageAttendance([
      { id: '3', subjectName: 'Lab', totalClasses: 0, attendedClasses: 0, updatedAt: '' },
    ]),
    null
  );
});

test('Exam date remaining days calculation handles upcoming, today, and past dates', () => {
  assert.equal(getDaysRemaining('2026-12-10', '2026-12-08'), 2);
  assert.equal(getDaysRemaining('2026-12-08', '2026-12-08'), 0);
  assert.equal(getDaysRemaining('2026-12-05', '2026-12-08'), -3);
  assert.equal(parseLocalDate('2026-02-30'), null);
  assert.equal(toLocalDateString(new Date(2026, 11, 8)), '2026-12-08');
});

test('Task filtering and sorting work accurately', () => {
  const tasks = [
    {
      id: '1',
      title: 'Binary Tree Lab',
      description: 'AVL rotations',
      subjectId: 's1',
      dueDate: '2026-12-10',
      priority: 'low' as const,
      status: 'pending' as const,
      createdAt: '',
    },
    {
      id: '2',
      title: 'Linear Algebra Quiz Prep',
      description: 'Eigenvalues',
      subjectId: 's2',
      dueDate: '2026-12-08',
      priority: 'high' as const,
      status: 'completed' as const,
      createdAt: '',
    },
  ];

  assert.equal(
    filterAndSortTasks(tasks, { search: 'binary', filter: 'all', sort: 'date-asc' }).length,
    1
  );
  assert.equal(
    filterAndSortTasks(tasks, { search: '', filter: 'completed', sort: 'date-asc' })[0].id,
    '2'
  );
  assert.equal(
    filterAndSortTasks(tasks, { search: '', filter: 'all', sort: 'priority-desc' })[0].id,
    '2'
  );
  assert.equal(
    filterAndSortTasks(tasks, { search: '', filter: 'all', sort: 'date-asc' })[0].id,
    '2'
  );
});

test('Study session totals, weekly summary, and subject breakdown match saved records', () => {
  assert.equal(formatDuration(0), '0m');
  assert.equal(formatDuration(45), '45m');
  assert.equal(formatDuration(90), '1h 30m');
  assert.equal(formatDuration(120), '2h');

  const sample = createOptionalSampleData();
  const today = toLocalDateString(new Date());
  assert.equal(getStudyMinutesForDate(sample.studySessions, today), 135);

  const weekly = getWeeklyStudyStats(sample.studySessions);
  assert.equal(weekly.totalMinutes, 90 + 45 + 120 + 75 + 150 + 60 + 95 + 165);

  const breakdown = getSubjectBreakdown(sample.subjects, sample.studySessions);
  assert.equal(breakdown[1].subject.id, 'sample_subj_cs');
  assert.equal(breakdown[1].minutes, 240);
  assert.equal(breakdown[0].subject.id, 'sample_subj_math');
  assert.equal(breakdown[0].minutes, 285);
});

test('LocalStorage handles corrupted data safely and JSON import validates strictly', () => {
  // First launch (empty storage) seeds starter data and persists it
  installMockStorage({});
  const firstLaunch = loadAppData();
  assert.equal(firstLaunch.recoveredFromCorruption, false);
  assert.equal(firstLaunch.data.subjects.length, 5);
  assert.equal(firstLaunch.data.tasks.length, 7);

  // Explicit empty save (Clear All Data) stays empty across reload
  assert.equal(saveAppData(getEmptyAppData()), true);
  const afterClear = loadAppData();
  assert.equal(afterClear.data.tasks.length, 0);

  // Corrupted storage recovers safely
  installMockStorage({ [STORAGE_KEY]: '{not valid json' });
  const corrupted = loadAppData();
  assert.equal(corrupted.recoveredFromCorruption, true);
  assert.deepEqual(corrupted.data.tasks, []);

  // Round-trip save & load
  const sample = createOptionalSampleData();
  assert.equal(saveAppData(sample), true);
  const loaded = loadAppData();
  assert.equal(loaded.recoveredFromCorruption, false);
  assert.equal(loaded.data.tasks.length, sample.tasks.length);
  assert.equal(loaded.data.settings.displayName, 'Alex');

  // Strict import validation rejects invalid JSON shapes
  assert.equal(validateImportPayload(null).ok, false);
  assert.equal(validateImportPayload({ foo: 'bar' }).ok, false);
  assert.equal(
    validateImportPayload({ ...getEmptyAppData(), exams: [{ name: '', subject: 'CS', date: '2026-12-08' }] }).ok,
    false
  );
  assert.equal(validateImportPayload(sample).ok, true);
});
