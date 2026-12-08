import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  ListTodo,
  Plus,
  UserCheck,
} from 'lucide-react';
import { useAppData } from '../context/AppContext';
import {
  calculateAverageAttendance,
  formatDuration,
  getStudyMinutesForDate,
  getSubjectBreakdown,
  getSubjectColorMeta,
  getTodaysTasks,
  getWeeklyStudyStats,
} from '../utils/calculations';
import {
  formatDisplayDate,
  formatLongToday,
  getDaysRemaining,
  getGreeting,
  getTodayDateString,
} from '../utils/date';
import {
  ProgressRing,
  TaskBreakdownChart,
  WeeklyStudyBarChart,
} from '../components/ui/Charts';
import { EmptyState } from '../components/ui/EmptyState';

export function DashboardPage() {
  const { data, toggleTaskStatus } = useAppData();
  const navigate = useNavigate();
  const today = getTodayDateString();

  const stats = useMemo(() => {
    const totalTasks = data.tasks.length;
    const completedTasks = data.tasks.filter((t) => t.status === 'completed').length;
    const pendingTasks = totalTasks - completedTasks;
    const highPriorityPending = data.tasks.filter(
      (t) => t.status === 'pending' && t.priority === 'high'
    ).length;

    const avgAttendance = calculateAverageAttendance(data.attendance);
    const todayStudyMinutes = getStudyMinutesForDate(data.studySessions, today);
    const goalMinutes = Math.max(15, data.settings.dailyStudyGoalMinutes);
    const dailyGoalPct = Math.min(100, Math.round((todayStudyMinutes / goalMinutes) * 100));

    return {
      totalTasks,
      completedTasks,
      pendingTasks,
      highPriorityPending,
      avgAttendance,
      todayStudyMinutes,
      goalMinutes,
      dailyGoalPct,
    };
  }, [data, today]);

  const todaysTasks = useMemo(() => getTodaysTasks(data.tasks), [data.tasks]);
  const weeklyStudy = useMemo(
    () => getWeeklyStudyStats(data.studySessions),
    [data.studySessions]
  );
  const subjectBreakdown = useMemo(
    () => getSubjectBreakdown(data.subjects, data.studySessions),
    [data.subjects, data.studySessions]
  );

  const upcomingExams = useMemo(() => {
    return data.exams
      .map((exam) => ({ exam, days: getDaysRemaining(exam.date, today) }))
      .filter((item) => item.days >= 0)
      .sort((a, b) => a.days - b.days)
      .slice(0, 4);
  }, [data.exams, today]);

  const subjectMap = useMemo(() => {
    return new Map(data.subjects.map((s) => [s.id, s]));
  }, [data.subjects]);

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#EFE7FF] via-[#F4EEFF] to-[#E5F0FF] rounded-2xl p-6 border border-[#DDD0FB] shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-violet-700 bg-white/80 px-2.5 py-1 rounded-full border border-[#DFD2FC]">
            {formatLongToday()}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
            {getGreeting()}, {data.settings.displayName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Here is your live academic overview across tasks, study hours, attendance, and exams.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            to="/tasks"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 transition-colors shadow-sm shadow-violet-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </Link>
          <Link
            to="/study"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-teal-800 bg-[#DFF9EE] border border-[#B5EBD4] hover:bg-[#CFF5E5] transition-colors"
          >
            <Clock className="w-4 h-4" />
            <span>Log Study</span>
          </Link>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          to="/tasks"
          className="bg-gradient-to-br from-[#F4EEFF] to-[#EADFFF] rounded-2xl p-5 border border-[#D7C6FD] shadow-xs hover:border-violet-400 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-violet-800 uppercase tracking-wide">
              Total Tasks
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/85 text-violet-700 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
              <ListTodo className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {stats.totalTasks}
          </p>
          <p className="text-xs text-violet-900/70 mt-1">
            {stats.totalTasks === 0
              ? 'No tasks created yet'
              : `${todaysTasks.length} scheduled for today`}
          </p>
        </Link>

        <Link
          to="/tasks"
          className="bg-gradient-to-br from-[#ECFFF6] to-[#D8FAEA] rounded-2xl p-5 border border-[#B3ECD2] shadow-xs hover:border-emerald-400 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide">
              Completed Tasks
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/85 text-emerald-700 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {stats.completedTasks}
          </p>
          <p className="text-xs text-emerald-900/70 mt-1">
            {stats.totalTasks > 0
              ? `${Math.round((stats.completedTasks / stats.totalTasks) * 100)}% completion rate`
              : 'Complete tasks to track progress'}
          </p>
        </Link>

        <Link
          to="/tasks"
          className="bg-gradient-to-br from-[#EDF5FF] to-[#DCEBFF] rounded-2xl p-5 border border-[#BAD6FE] shadow-xs hover:border-sky-400 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-sky-800 uppercase tracking-wide">
              Pending Tasks
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/85 text-sky-700 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {stats.pendingTasks}
          </p>
          <p className="text-xs text-sky-900/70 mt-1">
            {stats.highPriorityPending > 0
              ? `${stats.highPriorityPending} high priority remaining`
              : 'No urgent pending tasks'}
          </p>
        </Link>

        <Link
          to="/attendance"
          className="bg-gradient-to-br from-[#FFF0F4] to-[#FFE0EA] rounded-2xl p-5 border border-[#FCC2D5] shadow-xs hover:border-rose-400 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-800 uppercase tracking-wide">
              Average Attendance
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/85 text-rose-700 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {stats.avgAttendance === null ? '—' : `${stats.avgAttendance.toFixed(1)}%`}
          </p>
          <p className="text-xs mt-1">
            {stats.avgAttendance === null ? (
              <span className="text-rose-900/70">Add classes to calculate</span>
            ) : stats.avgAttendance >= 75 ? (
              <span className="text-emerald-700 font-semibold">Safe · Above 75% threshold</span>
            ) : (
              <span className="text-rose-700 font-semibold">Below 75% threshold</span>
            )}
          </p>
        </Link>
      </div>

      {/* Main Grid: Daily Progress + Weekly Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Study Progress */}
        <section className="bg-white/95 rounded-2xl p-6 border border-[#DFD4FA] border-t-4 border-t-[#A78BFA] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Daily Study Progress</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Goal: {formatDuration(stats.goalMinutes)} per day
              </p>
            </div>
            <Link
              to="/study"
              className="text-xs font-semibold text-violet-600 hover:text-violet-700 inline-flex items-center gap-1"
            >
              <span>Planner</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex items-center justify-center py-3">
            <ProgressRing
              percentage={stats.dailyGoalPct}
              size={140}
              strokeWidth={12}
              color={stats.dailyGoalPct >= 100 ? '#059669' : '#7C3AED'}
              label={formatDuration(stats.todayStudyMinutes)}
              sublabel={`${stats.dailyGoalPct}% of goal`}
            />
          </div>

          <div className="mt-4 pt-4 border-t border-[#F2EFF8] flex items-center justify-between text-xs text-slate-600">
            <span>
              {stats.todayStudyMinutes >= stats.goalMinutes
                ? 'Daily goal reached!'
                : `${formatDuration(stats.goalMinutes - stats.todayStudyMinutes)} remaining today`}
            </span>
            <Link
              to="/settings"
              className="font-medium text-violet-600 hover:underline"
            >
              Edit goal
            </Link>
          </div>
        </section>

        {/* Weekly Productivity Chart */}
        <section className="lg:col-span-2 bg-white/95 rounded-2xl p-6 border border-[#CFE2FD] border-t-4 border-t-[#7DD3FC] shadow-xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">7-Day Study Activity</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Total this week: {formatDuration(weeklyStudy.totalMinutes)} · Daily avg:{' '}
                {formatDuration(weeklyStudy.averagePerDay)}
              </p>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#F3EEFF] text-violet-700 self-start">
              {weeklyStudy.activeDays}/7 active days
            </span>
          </div>

          <WeeklyStudyBarChart
            data={weeklyStudy.daily}
            goalMinutes={stats.goalMinutes}
          />
        </section>
      </div>

      {/* Middle Row: Today's Tasks & Upcoming Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Tasks */}
        <section className="bg-white/95 rounded-2xl p-6 border border-[#C6F2E0] border-t-4 border-t-[#6EE7B7] shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Today&apos;s Tasks</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tasks due on {formatDisplayDate(today)}
              </p>
            </div>
            <Link
              to="/tasks"
              className="text-xs font-semibold text-violet-600 hover:text-violet-700 inline-flex items-center gap-1"
            >
              <span>Manage all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {todaysTasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks due today"
              description="Tasks scheduled for today will appear here so you can check them off easily."
              actionLabel="Go to Task Manager"
              onAction={() => navigate('/tasks')}
            />
          ) : (
            <ul className="space-y-2.5">
              {todaysTasks.map((task) => {
                const subject = subjectMap.get(task.subjectId);
                const subjectColor = subject ? getSubjectColorMeta(subject.color) : null;
                const isDone = task.status === 'completed';
                return (
                  <li
                    key={task.id}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors ${
                      isDone
                        ? 'bg-[#FAF8F5] border-[#EFEBF5]'
                        : 'bg-white border-[#E8E4EF] hover:border-violet-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleTaskStatus(task.id)}
                      aria-label={
                        isDone
                          ? `Mark "${task.title}" as pending`
                          : `Mark "${task.title}" as completed`
                      }
                      className="mt-0.5 text-violet-600 hover:text-violet-800 cursor-pointer shrink-0"
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-300 hover:text-violet-500" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold ${
                          isDone ? 'line-through text-slate-400' : 'text-slate-800'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {subject && subjectColor && (
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${subjectColor.bg} ${subjectColor.text} ${subjectColor.border}`}
                          >
                            {subject.name}
                          </span>
                        )}
                        <span
                          className={`text-[11px] font-semibold capitalize px-2 py-0.5 rounded-md ${
                            task.priority === 'high'
                              ? 'bg-[#FFF1F3] text-rose-700'
                              : task.priority === 'medium'
                                ? 'bg-[#FFF8EB] text-amber-700'
                                : 'bg-[#EEF6FF] text-sky-700'
                          }`}
                        >
                          {task.priority}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Upcoming Exams */}
        <section className="bg-white/95 rounded-2xl p-6 border border-[#FDE2B4] border-t-4 border-t-[#FBBF24] shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Upcoming Exams</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sorted by nearest examination date
              </p>
            </div>
            <Link
              to="/exams"
              className="text-xs font-semibold text-violet-600 hover:text-violet-700 inline-flex items-center gap-1"
            >
              <span>View countdowns</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {upcomingExams.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-10 px-6 rounded-2xl border border-dashed border-[#DFD9EC] bg-[#FDFCFE]">
              <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mb-3">
                <CalendarClock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-800">No upcoming exams</h3>
              <p className="text-sm text-slate-500 max-w-sm mt-1">
                Add your exam schedule in Exam Countdown to track remaining days automatically.
              </p>
              <Link
                to="/exams"
                className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-xl transition-colors"
              >
                Add Exam
              </Link>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {upcomingExams.map(({ exam, days }) => {
                const isSoon = days <= 7;
                return (
                  <li
                    key={exam.id}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border ${
                      isSoon
                        ? 'bg-amber-50/50 border-amber-200'
                        : 'bg-white border-[#E8E4EF]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {exam.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {exam.subject} · {formatDisplayDate(exam.date)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold px-3 py-1.5 rounded-xl tabular-nums ${
                        days === 0
                          ? 'bg-rose-600 text-white'
                          : isSoon
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-[#EDE9FE] text-violet-700'
                      }`}
                    >
                      {days === 0 ? 'Today' : days === 1 ? '1 day left' : `${days} days left`}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Bottom Row: Subject-wise Study Stats & Task Productivity Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subject-wise Study Statistics */}
        <section className="bg-white/95 rounded-2xl p-6 border border-[#FCD6E2] border-t-4 border-t-[#F472B6] shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Subject-wise Study Time</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Calculated from your recorded study sessions
              </p>
            </div>
            <Link
              to="/study"
              className="text-xs font-semibold text-violet-600 hover:text-violet-700 inline-flex items-center gap-1"
            >
              <span>Subjects</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {subjectBreakdown.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-8 px-4 rounded-2xl border border-dashed border-[#DFD9EC] bg-[#FDFCFE]">
              <BookOpen className="w-8 h-8 text-violet-500 mb-2" />
              <p className="text-sm font-semibold text-slate-800">No subjects added yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Create subjects in the Study Planner to see per-subject statistics.
              </p>
              <Link
                to="/study"
                className="mt-3 px-3.5 py-1.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-lg transition-colors"
              >
                Open Study Planner
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {subjectBreakdown.map(({ subject, minutes, progressPct, sharePct }) => {
                const color = getSubjectColorMeta(subject.color);
                return (
                  <div key={subject.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${color.dot}`} />
                        <span className="font-semibold text-slate-800 truncate">
                          {subject.name}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-slate-600 tabular-nums shrink-0">
                        {formatDuration(minutes)} ({sharePct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#F2EFF8] overflow-hidden">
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

        {/* Task Productivity Breakdown */}
        <section className="bg-white/95 rounded-2xl p-6 border border-[#D4DAFE] border-t-4 border-t-[#818CF8] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Task Productivity</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live distribution of completed vs pending tasks
              </p>
            </div>
            <Link
              to="/tasks"
              className="text-xs font-semibold text-violet-600 hover:text-violet-700 inline-flex items-center gap-1"
            >
              <span>Open Tasks</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <TaskBreakdownChart
            completed={stats.completedTasks}
            pending={stats.pendingTasks}
            highPriorityPending={stats.highPriorityPending}
          />

          <div className="mt-6 pt-4 border-t border-[#F2EFF8] flex items-center justify-between text-xs text-slate-500">
            <span>All metrics reflect your saved LocalStorage data.</span>
            <Link to="/settings" className="font-medium text-violet-600 hover:underline">
              Backup JSON
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
