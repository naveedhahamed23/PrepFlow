import { CalendarClock } from "lucide-react";

export default function UpcomingDeadlinesCard({ deadlines = [] }) {
  return (
    <div className="rounded-xl border border-[#1E2D45] bg-[#0D1424] p-4 shadow-sm">
      <h3 className="text-sm font-bold text-white">Upcoming Tasks</h3>
      {deadlines.length === 0 ? (
        <div className="mt-3 py-4 text-center text-xs text-text-muted">No upcoming tasks.</div>
      ) : (
        <div className="mt-3 space-y-2.5">
          {deadlines.slice(0, 4).map((task) => (
            <div key={task.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#1E2D45] bg-[#070C16]/60 p-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <CalendarClock size={16} className="shrink-0 text-blue-400" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-white">{task.title}</p>
                  <p className="text-[11px] text-text-muted">{task.category}</p>
                </div>
              </div>
              <time className="shrink-0 text-[11px] font-semibold text-blue-300" dateTime={task.date}>{task.date}</time>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
