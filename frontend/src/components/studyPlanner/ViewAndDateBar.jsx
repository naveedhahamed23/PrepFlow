import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon, Clock, LayoutGrid } from "lucide-react";
import Button from "../ui/Button";
import { cn } from "../../utils/cn";

const localDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export default function ViewAndDateBar({
  viewMode,
  setViewMode,
  selectedDate,
  setSelectedDate,
  onOpenAddTask,
}) {
  // Format date nicely: e.g. "September 11, 2026"
  const formattedDateStr = new Date(selectedDate + "T00:00:00").toLocaleDateString(
    "en-US",
    {
      month: "long",
      day: "numeric",
      year: "numeric",
    }
  );

  const handlePrevDay = () => {
    const d = new Date(selectedDate + "T00:00:00");
    d.setDate(d.getDate() - 1);
    setSelectedDate(localDate(d));
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate + "T00:00:00");
    d.setDate(d.getDate() + 1);
    setSelectedDate(localDate(d));
  };

  const handleTodayClick = () => {
    setSelectedDate(localDate(new Date()));
  };

  return (
    <div className="mb-6 flex min-w-0 flex-col items-stretch justify-between gap-3 rounded-xl border border-[#1E2D45] bg-[#0D1424] p-3 lg:flex-row lg:items-center">
      {/* Left: View Tabs */}
      <div role="group" aria-label="Planner view" className="grid grid-cols-3 items-center gap-1 rounded-lg border border-[#1E2D45]/60 bg-[#070C16] p-1 lg:flex">
        {[
          { id: "today", label: "Today", icon: Clock },
          { id: "week", label: "Week", icon: LayoutGrid },
          { id: "month", label: "Month", icon: CalendarIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = viewMode === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setViewMode(tab.id)}
              type="button"
              aria-pressed={isActive}
              className={cn(
                "flex min-h-9 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-300 sm:px-3.5",
                isActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                  : "text-text-muted hover:text-white hover:bg-white/5"
              )}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Middle: Date Navigation */}
      <div className="flex min-w-0 items-center justify-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={handlePrevDay}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#263650] bg-[#080F1D] text-text-muted transition-colors hover:border-blue-500/50 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
          aria-label="Previous day"
        >
          <ChevronLeft size={16} />
        </button>

        <span aria-live="polite" className="min-w-0 flex-1 text-center text-xs font-bold text-white sm:min-w-[150px] sm:flex-none sm:text-sm">
          {formattedDateStr}
        </span>

        <button
          type="button"
          onClick={handleNextDay}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#263650] bg-[#080F1D] text-text-muted transition-colors hover:border-blue-500/50 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
          aria-label="Next day"
        >
          <ChevronRight size={16} />
        </button>

        {selectedDate !== localDate(new Date()) && (
          <button
            type="button"
            onClick={handleTodayClick}
            className="ml-1 min-h-9 shrink-0 rounded-md border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-300 transition-colors hover:bg-blue-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
          >
            Today
          </button>
        )}
      </div>

      {/* Right: Add Task CTA */}
      <Button
        onClick={() => onOpenAddTask()}
        className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/20 transition-colors hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 lg:w-auto"
      >
        <Plus size={16} />
        <span>Add Task</span>
      </Button>
    </div>
  );
}
