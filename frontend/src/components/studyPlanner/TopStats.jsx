import { CalendarCheck2, Clock, ListChecks, AlertCircle } from "lucide-react";

const parseDurationMinutes = (duration) => {
  const value = String(duration || "");
  const hours = Number.parseInt(value.match(/(\d+)\s*h/i)?.[1] || "0", 10);
  const minutes = Number.parseInt(value.match(/(\d+)\s*m/i)?.[1] || "0", 10);
  return (hours * 60) + minutes;
};

const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours && remainder) return `${hours}h ${remainder}m`;
  if (hours) return `${hours}h`;
  return `${remainder}m`;
};

export default function TopStats({ tasks = [], selectedDate }) {
  const todaysTasks = tasks.filter((task) => task.date === selectedDate);
  const completed = todaysTasks.filter((task) => task.completed).length;
  const completionPercent = todaysTasks.length
    ? Math.round((completed / todaysTasks.length) * 100)
    : 0;
  const plannedMinutes = todaysTasks.reduce((sum, task) => sum + parseDurationMinutes(task.duration), 0);
  const pendingTasks = tasks.filter((task) => !task.completed).length;
  const highPriority = tasks.filter((task) => !task.completed && task.priority === "High").length;
  const dateLabel = selectedDate
    ? new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : "selected day";
  const cards = [
    {
      label: "Tasks completed",
      value: `${completed} / ${todaysTasks.length}`,
      detail: `${completionPercent}% complete on ${dateLabel}`,
      icon: CalendarCheck2,
      accent: "blue",
      progress: completionPercent,
    },
    {
      label: "Planned study time",
      value: formatDuration(plannedMinutes),
      detail: `Scheduled for ${dateLabel}`,
      icon: Clock,
      accent: "cyan",
    },
    {
      label: "Tasks remaining",
      value: pendingTasks,
      detail: "Open tasks across all dates",
      icon: ListChecks,
      accent: "orange",
    },
    {
      label: "High priority",
      value: highPriority,
      detail: "Open tasks across all dates",
      icon: AlertCircle,
      accent: "blue",
    },
  ];

  return (
    <section aria-label="Study planner statistics" className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, detail, icon: Icon, accent, progress }) => (
        <div key={label} className="relative min-w-0 overflow-hidden rounded-xl border border-[#1E2D45] bg-[#0D1424] p-4 shadow-sm transition-colors hover:border-blue-500/40">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium text-text-muted">{label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-white">{value}</p>
              <p className="mt-1 text-[11px] leading-4 text-text-muted">{detail}</p>
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${accent === "cyan" ? "bg-sky-500/10 text-sky-400" : accent === "orange" ? "bg-amber-500/10 text-amber-400" : "bg-blue-500/10 text-blue-400"}`}>
              <Icon size={20} />
            </div>
          </div>
          {progress !== undefined ? (
            <div
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#162238]"
              role="progressbar"
              aria-label={`Completion on ${dateLabel}`}
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-blue-400 transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          ) : (
            <div aria-hidden="true" className="mt-3 h-1.5 rounded-full bg-[#162238]" />
          )}
        </div>
      ))}
    </section>
  );
}
