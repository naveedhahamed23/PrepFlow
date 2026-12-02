import { CalendarClock, CalendarPlus } from "lucide-react";
import { CATEGORIES } from "../../data/studyPlannerData";

export default function UpcomingDeadlinesCard({ deadlines = [] }) {
  return (
    <section aria-label="Upcoming tasks" className="rounded-xl border border-[#1E2D45] bg-[#0D1424] p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-white">Upcoming Tasks</h2>
        <span className="text-[10px] font-medium text-text-muted">Next {Math.min(deadlines.length, 4)}</span>
      </div>
      {deadlines.length === 0 ? (
        <div className="mt-3 flex flex-col items-center rounded-lg border border-dashed border-[#263650] px-4 py-6 text-center">
          <CalendarPlus size={19} className="text-slate-500" />
          <p className="mt-2 text-xs font-medium text-slate-300">You’re all clear</p>
          <p className="mt-1 text-[11px] leading-4 text-text-muted">Tasks scheduled for future dates will appear here.</p>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {deadlines.slice(0, 4).map((task) => (
            <article key={task.id} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-[#1E2D45] bg-[#080F1D]/70 p-2.5 transition-colors hover:border-blue-400/30">
              <div className="flex min-w-0 items-start gap-2.5">
                <CalendarClock size={16} className="mt-0.5 shrink-0 text-blue-300" />
                <div className="min-w-0">
                  <p className="break-words text-xs font-medium leading-4 text-white [overflow-wrap:anywhere]">{task.title}</p>
                  <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5">
                    <span
                      className="max-w-full truncate rounded px-1.5 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: (CATEGORIES[task.category] || CATEGORIES.Other).bg,
                        color: (CATEGORIES[task.category] || CATEGORIES.Other).color,
                      }}
                    >
                      {(CATEGORIES[task.category] || CATEGORIES.Other).label}
                    </span>
                    {task.priority && (
                      <span className={`text-[10px] font-medium ${task.priority === "High" ? "text-rose-300" : "text-text-muted"}`}>
                        {task.priority}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <time className="shrink-0 text-right text-[11px] font-semibold leading-4 text-blue-300" dateTime={task.date}>
                {new Date(`${task.date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </time>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
