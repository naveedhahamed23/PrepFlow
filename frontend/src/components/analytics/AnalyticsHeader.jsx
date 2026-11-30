import { CalendarRange } from "lucide-react";

export default function AnalyticsHeader({ timeRange, setTimeRange }) {
  return (
    <header className="pf-page-header">
      <div>
        <p className="pf-eyebrow">Learning workspace / Activity</p>
        <h1 className="pf-page-title">Analytics</h1>
        <p className="pf-page-lead">Review practice patterns and progress recorded in your account.</p>
      </div>
      <label className="flex min-h-10 items-center gap-2 rounded-md border border-bg-border bg-bg-card px-3 text-sm text-text">
        <CalendarRange size={16} className="text-text-muted" aria-hidden="true" />
        <span className="sr-only">Analytics time range</span>
        <select
          value={timeRange}
          onChange={(event) => setTimeRange(event.target.value)}
          className="min-h-10 cursor-pointer bg-transparent pr-2 text-sm text-text focus:outline-none"
        >
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
          <option value="year">This year</option>
          <option value="all">All time</option>
        </select>
      </label>
    </header>
  );
}
