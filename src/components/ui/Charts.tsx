import { formatDuration } from '../../utils/calculations';

interface ProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  sublabel?: string;
}

export function ProgressRing({
  percentage,
  size = 112,
  strokeWidth = 10,
  color = '#7C3AED',
  trackColor = '#EDE9FE',
  label,
  sublabel,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        {label !== undefined && (
          <span className="text-lg font-bold text-slate-900 leading-tight">{label}</span>
        )}
        {sublabel !== undefined && (
          <span className="text-[11px] font-medium text-slate-500 mt-0.5">{sublabel}</span>
        )}
      </div>
    </div>
  );
}

interface DailyBarPoint {
  date: string;
  shortDay: string;
  fullLabel: string;
  minutes: number;
}

const PASTEL_BAR_COLORS = [
  '#A78BFA', // pastel lavender
  '#7DD3FC', // pastel sky
  '#6EE7B7', // pastel mint
  '#FDBA74', // pastel peach
  '#F9A8D4', // pastel pink
  '#93C5FD', // pastel periwinkle
  '#8B5CF6', // soft violet
];

export function WeeklyStudyBarChart({
  data,
  goalMinutes,
}: {
  data: DailyBarPoint[];
  goalMinutes: number;
}) {
  const maxMinutes = Math.max(goalMinutes, ...data.map((d) => d.minutes), 60);

  return (
    <div className="space-y-3 pt-2">
      <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44">
        {data.map((point, idx) => {
          const heightPct = maxMinutes > 0 ? Math.round((point.minutes / maxMinutes) * 100) : 0;
          const metGoal = goalMinutes > 0 && point.minutes >= goalMinutes;
          const barColor = PASTEL_BAR_COLORS[idx % PASTEL_BAR_COLORS.length];
          return (
            <div key={point.date} className="flex flex-col items-center h-full justify-end group">
              <div className="text-[11px] font-semibold text-slate-600 mb-1.5 tabular-nums whitespace-nowrap">
                {point.minutes > 0 ? formatDuration(point.minutes) : '0m'}
              </div>
              <div className="w-full max-w-[40px] flex-1 flex items-end bg-[#F3EFFC] border border-[#EAE2FA] rounded-xl overflow-hidden p-0.5">
                <div
                  className="w-full rounded-[10px] transition-all duration-500"
                  style={{
                    height: point.minutes > 0 ? `${Math.max(10, heightPct)}%` : '0%',
                    backgroundColor: point.minutes > 0 ? barColor : 'transparent',
                  }}
                  title={`${point.fullLabel}: ${formatDuration(point.minutes)}${metGoal ? ' (Goal met!)' : ''}`}
                />
              </div>
              <span
                className={`text-xs font-semibold mt-2 ${
                  metGoal ? 'text-emerald-700' : 'text-slate-600'
                }`}
              >
                {point.shortDay}
              </span>
            </div>
          );
        })}
      </div>

      {goalMinutes > 0 && (
        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-[#EEE8FA]">
          <span>
            Daily goal target:{' '}
            <strong className="text-violet-700">{formatDuration(goalMinutes)}</strong>
          </span>
          <span className="text-emerald-700 font-medium">Green day labels met daily goal</span>
        </div>
      )}
    </div>
  );
}

interface TaskBreakdownBarProps {
  completed: number;
  pending: number;
  highPriorityPending: number;
}

export function TaskBreakdownChart({
  completed,
  pending,
  highPriorityPending,
}: TaskBreakdownBarProps) {
  const total = completed + pending;
  const completedPct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const pendingPct = total > 0 ? 100 - completedPct : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-2xl font-bold text-slate-900">{completedPct}%</p>
          <p className="text-xs text-slate-500">Completion rate ({completed} of {total})</p>
        </div>
        {highPriorityPending > 0 && (
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
            {highPriorityPending} high priority pending
          </span>
        )}
      </div>

      <div className="h-3.5 w-full rounded-full bg-[#F3EFFA] overflow-hidden flex">
        {total > 0 ? (
          <>
            <div
              className="bg-[#34D399] h-full transition-all duration-500"
              style={{ width: `${completedPct}%` }}
              title={`Completed: ${completed}`}
            />
            <div
              className="bg-[#93C5FD] h-full transition-all duration-500"
              style={{ width: `${pendingPct}%` }}
              title={`Pending: ${pending}`}
            />
          </>
        ) : (
          <div className="w-full h-full bg-slate-100" />
        )}
      </div>

      <div className="flex items-center gap-5 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#34D399]" />
          <span>Completed ({completed})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#93C5FD]" />
          <span>Pending ({pending})</span>
        </div>
      </div>
    </div>
  );
}
