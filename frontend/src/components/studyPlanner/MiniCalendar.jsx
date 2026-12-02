import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CATEGORIES } from "../../data/studyPlannerData";
import { cn } from "../../utils/cn";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dateString = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const todayString = () => dateString(new Date());

export default function MiniCalendar({ selectedDate, onSelectDate, tasks = [] }) {
  const [currentYear, setCurrentYear] = useState(() => new Date(`${selectedDate}T00:00:00`).getFullYear());
  const [currentMonth, setCurrentMonth] = useState(() => new Date(`${selectedDate}T00:00:00`).getMonth());

  useEffect(() => {
    const date = new Date(`${selectedDate}T00:00:00`);
    setCurrentYear(date.getFullYear());
    setCurrentMonth(date.getMonth());
  }, [selectedDate]);

  const monthName = new Date(currentYear, currentMonth, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();
  const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysGrid = [
    ...Array.from({ length: firstDayOfWeek }, (_, index) => ({ key: `empty-${index}` })),
    ...Array.from({ length: totalDaysInMonth }, (_, index) => ({ key: `day-${index + 1}`, day: index + 1 })),
  ];
  const taskDatesMap = {};
  tasks.forEach((task) => {
    if (typeof task.date !== "string" || !task.date) return;
    const [year, month, day] = task.date.split("-").map(Number);
    if (year === currentYear && month - 1 === currentMonth) {
      taskDatesMap[day] ||= new Set();
      taskDatesMap[day].add(task.category || "Other");
    }
  });

  const changeMonth = (amount) => {
    const date = new Date(currentYear, currentMonth + amount, 1);
    setCurrentYear(date.getFullYear());
    setCurrentMonth(date.getMonth());
  };
  const today = todayString();

  return (
    <section aria-label="Calendar" className="rounded-xl border border-[#1E2D45] bg-[#0D1424] p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-white">Calendar</h2>
        <div className="flex items-center gap-1">
          <span className="mr-1 text-[11px] font-medium text-text-muted">{monthName}</span>
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#263650] bg-[#080F1D] text-text-muted transition-colors hover:border-blue-400/50 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
            aria-label="Previous calendar month"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            onClick={() => changeMonth(1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#263650] bg-[#080F1D] text-text-muted transition-colors hover:border-blue-400/50 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
            aria-label="Next calendar month"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-text-muted">
        {WEEKDAYS.map((day) => <div key={day}>{day}</div>)}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {daysGrid.map((cell) => {
          if (!cell.day) return <div key={cell.key} aria-hidden="true" className="h-9" />;
          const date = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(cell.day).padStart(2, "0")}`;
          const isSelected = selectedDate === date;
          const isToday = today === date;
          const categories = Array.from(taskDatesMap[cell.day] || []);

          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => onSelectDate(date)}
              aria-label={`${new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}${categories.length ? `, ${categories.length} task ${categories.length === 1 ? "category" : "categories"}` : ""}${isToday ? ", today" : ""}`}
              aria-pressed={isSelected}
              aria-current={isToday ? "date" : undefined}
              className={cn(
                "relative flex h-9 min-w-0 flex-col items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-300",
                isSelected
                  ? `bg-blue-600 text-white shadow-sm shadow-blue-600/25 ${isToday ? "ring-2 ring-inset ring-blue-200/70" : ""}`
                  : isToday
                    ? "border border-blue-400/50 bg-blue-500/5 text-blue-300"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
              )}
            >
              <span>{cell.day}</span>
              {categories.length > 0 && (
                <span aria-hidden="true" className="absolute bottom-1 flex max-w-[80%] gap-0.5">
                  {categories.slice(0, 3).map((category) => (
                    <span
                      key={category}
                      className="h-1 w-1 rounded-full"
                      style={{ backgroundColor: (CATEGORIES[category] || CATEGORIES.Other).color }}
                    />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-3 border-t border-[#1E2D45]/60 pt-2 text-[10px] text-text-muted">
        Dots show scheduled task categories.
      </p>
    </section>
  );
}
