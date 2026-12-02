import { ChevronLeft, ChevronRight } from "lucide-react";
import { CATEGORIES } from "../../data/studyPlannerData";

const dateString = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const todayString = () => dateString(new Date());
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function MonthView({ selectedDate, onSelectDate, tasks = [], onEditTask }) {
  const selected = new Date(`${selectedDate}T00:00:00`);
  const year = selected.getFullYear();
  const month = selected.getMonth();
  const today = todayString();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const adjustedFirstDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
  const cells = [
    ...Array.from({ length: adjustedFirstDay }, (_, index) => ({ key: `empty-${index}` })),
    ...Array.from({ length: daysInMonth }, (_, index) => ({ key: `day-${index + 1}`, day: index + 1 })),
  ];

  const changeMonth = (amount) => {
    const nextMonth = new Date(year, month + amount, 1);
    const day = Math.min(selected.getDate(), new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate());
    nextMonth.setDate(day);
    onSelectDate(dateString(nextMonth));
  };

  return (
    <section aria-label="Monthly study plan" className="min-w-0 rounded-xl border border-[#1E2D45] bg-[#0D1424] p-3 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-text-muted">Month view</p>
          <h2 className="mt-1 text-base font-bold text-white sm:text-lg">
            {selected.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </h2>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#263650] bg-[#080F1D] text-text-muted transition-colors hover:border-blue-400/50 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
            aria-label="Previous month"
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            onClick={() => changeMonth(1)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#263650] bg-[#080F1D] text-text-muted transition-colors hover:border-blue-400/50 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
            aria-label="Next month"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-text-muted sm:gap-2 sm:text-xs">
        {WEEKDAYS.map((day) => (
          <div key={day} className="pb-1">{day}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {cells.map((cell) => {
          if (!cell.day) {
            return <div key={cell.key} aria-hidden="true" className="min-h-[76px] rounded-lg bg-[#080F1D]/40 sm:min-h-[110px]" />;
          }

          const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(cell.day).padStart(2, "0")}`;
          const isSelected = selectedDate === date;
          const isToday = today === date;
          const dayTasks = tasks.filter((task) => task.date === date);

          return (
            <div
              key={cell.key}
              className={`flex min-h-[76px] min-w-0 flex-col overflow-hidden rounded-lg border p-1 transition-colors sm:min-h-[110px] sm:p-2 ${
                isSelected
                  ? isToday
                    ? "border-blue-300/70 bg-blue-500/10 ring-1 ring-inset ring-blue-200/20"
                    : "border-blue-400/60 bg-blue-500/10"
                  : isToday
                    ? "border-blue-400/35 bg-[#0B1628]"
                    : "border-[#1E2D45] bg-[#080F1D] hover:border-blue-500/35"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectDate(date)}
                aria-label={`Select ${new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}${isToday ? ", today" : ""}`}
                aria-pressed={isSelected}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-300 ${
                  isSelected
                    ? `bg-blue-500 text-white ${isToday ? "ring-2 ring-blue-200/60" : ""}`
                    : isToday
                      ? "border border-blue-400/50 text-blue-300"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                {cell.day}
              </button>

              <div className="mt-1 min-w-0 space-y-0.5">
                {dayTasks.slice(0, 3).map((task) => {
                  const category = CATEGORIES[task.category] || CATEGORIES.Other;
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => {
                        onSelectDate(date);
                        onEditTask?.(task);
                      }}
                      title={`${task.title} · ${category.label}`}
                      className="block w-full min-w-0 truncate rounded px-1 py-0.5 text-left text-[9px] font-semibold leading-3 transition-[filter] hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white sm:text-[10px]"
                      style={{ backgroundColor: category.bg, color: category.color }}
                    >
                      {task.title}
                    </button>
                  );
                })}
                {dayTasks.length > 3 && (
                  <span className="block truncate px-1 text-[9px] font-medium text-text-muted sm:text-[10px]">
                    +{dayTasks.length - 3} more
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
