import { CalendarDays, ChevronRight, Plus } from "lucide-react";
import TaskCard from "./TaskCard";

const dateString = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const todayString = () => dateString(new Date());

export default function WeekView({
  tasks = [],
  selectedDate,
  onOpenAddTask,
  onSelectDate,
  onToggleComplete,
  onEditTask,
  onDeleteTask,
}) {
  const anchor = new Date(`${selectedDate}T00:00:00`);
  const mondayOffset = (anchor.getDay() + 6) % 7;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() - mondayOffset);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return {
      key: dateString(date),
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
      date: dateString(date),
      dayNumber: date.getDate(),
    };
  });
  const today = todayString();

  return (
    <section aria-label="Week schedule" className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
      {days.map((day) => {
        const dayTasks = tasks.filter((task) => task.date === day.date);
        const isSelected = selectedDate === day.date;
        const isToday = today === day.date;

        return (
          <section
            key={day.key}
            aria-label={`${day.label}, ${day.date}`}
            className={`flex h-[340px] min-w-0 flex-col overflow-hidden rounded-xl border bg-[#0D1424] transition-colors ${
              isSelected ? "border-blue-400/50 shadow-[0_0_0_1px_rgba(96,165,250,0.12)]" : "border-[#1E2D45] hover:border-blue-500/30"
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#1E2D45]/70 px-3 py-2.5">
              <button
                type="button"
                onClick={() => onSelectDate(day.date)}
                aria-pressed={isSelected}
                className="flex min-w-0 items-center gap-2 rounded-md text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                  isSelected ? "bg-blue-500 text-white" : isToday ? "border border-blue-400/50 text-blue-300" : "bg-[#101A2B] text-slate-300"
                }`}>
                  {day.dayNumber}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-white">{day.label}</span>
                  {isToday && <span className="block text-[10px] font-medium text-blue-300">Today</span>}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAddTask(day.date)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-blue-500/10 hover:text-blue-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
                title={`Add a task on ${day.date}`}
                aria-label={`Add a task on ${day.date}`}
              >
                <Plus size={16} />
              </button>
            </div>

            <div className="planner-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto p-2.5">
              {dayTasks.length === 0 ? (
                <div className="flex min-h-28 flex-col items-center justify-center gap-2 text-center">
                  <CalendarDays size={18} className="text-slate-600" />
                  <p className="text-[11px] text-text-muted">Nothing scheduled</p>
                  <button
                    type="button"
                    onClick={() => onOpenAddTask(day.date)}
                    className="inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-[11px] font-semibold text-blue-300 transition-colors hover:bg-blue-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300"
                  >
                    Add task <ChevronRight size={13} />
                  </button>
                </div>
              ) : (
                dayTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    compact
                    onToggleComplete={onToggleComplete}
                    onEditTask={onEditTask}
                    onDeleteTask={onDeleteTask}
                  />
                ))
              )}
            </div>

            {dayTasks.length > 0 && (
              <p className="border-t border-[#1E2D45]/70 px-3 py-2 text-[10px] text-text-muted">
                {dayTasks.length} {dayTasks.length === 1 ? "task" : "tasks"}
              </p>
            )}
          </section>
        );
      })}
    </section>
  );
}
