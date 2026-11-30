import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowUpRight, BookOpen, CalendarDays, Check, Clock3, Code2, Flame, Mic, Target } from "lucide-react";
import { Link } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import dashboardService from "../services/dashboardService";

const activityColors = {
  dsa: "#3B82F6",
  aptitude: "#60A5FA",
  interview: "#2563EB",
  study: "#93C5FD",
  others: "#1D4ED8",
};

function ActivityTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-md border border-bg-border bg-bg-card px-3 py-2 text-xs shadow-card">
      <p className="mb-1.5 font-medium text-text-muted">{label}</p>
      {payload.map((item) => (
        <p key={item.dataKey} className="flex items-center justify-between gap-5 py-0.5 text-text">
          <span>{item.name}</span>
          <span className="font-semibold tabular-nums">{item.value}</span>
        </p>
      ))}
    </div>
  );
}

function LoadingDashboard() {
  return (
    <div className="pf-page" aria-label="Loading dashboard" aria-busy="true">
      <div className="h-24 animate-pulse rounded-lg bg-bg-card" />
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="h-32 animate-pulse rounded-lg bg-bg-card" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-lg bg-bg-card" />
    </div>
  );
}

function Metric({ label, value, note, icon: Icon }) {
  return (
    <section className="pf-panel">
      <div className="flex items-center justify-between gap-4">
        <p className="pf-data-label">{label}</p>
        <Icon size={16} className="text-primary-light" aria-hidden="true" />
      </div>
      <p className="pf-data-value">{value}</p>
      <p className="mt-1 text-sm text-text-muted">{note}</p>
    </section>
  );
}

function DashboardLink({ to, icon: Icon, children }) {
  return (
    <Link
      to={to}
      className="group flex min-h-11 items-center justify-between gap-3 border-b border-bg-border py-3 text-sm text-text transition-colors last:border-b-0 hover:text-primary-light"
    >
      <span className="flex items-center gap-3">
        <Icon size={16} className="text-text-muted transition-colors group-hover:text-primary-light" aria-hidden="true" />
        {children}
      </span>
      <ArrowUpRight size={15} className="text-text-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

export default function Dashboard() {
  const { data, loading, error, refetch } = useFetch(
    (signal) => dashboardService.getDashboard(signal),
    [],
  );

  if (loading) return <LoadingDashboard />;

  if (error || !data) {
    return (
      <div className="pf-page">
        <div className="pf-panel" role="alert">
          <h1 className="pf-panel-title">Dashboard data is unavailable</h1>
          <p className="pf-panel-copy">Your progress could not be loaded. Try again when your connection is available.</p>
          <button type="button" className="pf-control mt-5" onClick={refetch}>Retry dashboard</button>
        </div>
      </div>
    );
  }

  const today = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const activity = data.activityTimeline || [];
  const hasActivity = activity.some((day) => Object.keys(activityColors).some((key) => Number(day[key]) > 0));
  const todayTasks = data.todaysProgress?.tasks || [];
  const completedToday = data.todaysProgress?.completed || 0;
  const totalToday = data.todaysProgress?.total || 0;
  const dsa = data.metrics?.dsa;
  const dsaProgress = Math.min(100, Math.max(0, Number(dsa?.progress) || 0));

  return (
    <div className="pf-page">
      <header className="pf-page-header">
        <div>
          <p className="pf-eyebrow">{today}</p>
          <h1 className="pf-page-title">Welcome back{data.userName ? `, ${data.userName.split(" ")[0]}` : ""}</h1>
          <p className="pf-page-lead">A clear view of your practice, study plan, and recent work.</p>
        </div>
        <Link to="/app/planner" className="pf-control pf-control--primary">
          <CalendarDays size={16} aria-hidden="true" />
          Open study planner
        </Link>
      </header>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
        <div className="pf-panel pf-panel--feature flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="pf-eyebrow">DSA practice</p>
            <h2 className="text-2xl font-semibold tracking-tight text-text">
              {dsa?.value ?? "—"} <span className="text-base font-medium text-text-muted">problems solved</span>
            </h2>
            <p className="mt-2 text-sm text-text-muted">{dsa?.goal || "No tracked problems yet"}</p>
            <div className="mt-5 max-w-xl">
              <div
                className="pf-progress-track"
                role="progressbar"
                aria-label="Tracked DSA problems solved"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={dsaProgress}
              >
                <div className="pf-progress-fill" style={{ width: `${dsaProgress}%` }} />
              </div>
              <p className="mt-2 text-xs text-text-muted">{dsaProgress}% of tracked problems solved</p>
            </div>
          </div>
          <Link to="/app/dsa" className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-medium text-primary-light transition-colors hover:text-text">
            Review DSA progress <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Metric
            label="Study time"
            value={data.metrics?.studyTime?.value ?? "—"}
            note={data.metrics?.studyTime?.goal || "No completed study time recorded"}
            icon={Clock3}
          />
          <Metric
            label="Study streak"
            value={Number.isFinite(data.studyStreak) ? `${data.studyStreak} days` : "—"}
            note={data.studyStreak ? "Consecutive days with recorded activity" : "No active streak recorded"}
            icon={Flame}
          />
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.75fr)]">
        <div className="pf-panel min-h-[340px]">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="pf-panel-title">Weekly activity</h2>
              <p className="pf-panel-copy">Practice and completed study tasks from your account.</p>
            </div>
            <Link to="/app/analytics" className="text-sm font-medium text-primary-light hover:text-text">
              View analytics <ArrowUpRight size={14} className="ml-1 inline" aria-hidden="true" />
            </Link>
          </div>
          {hasActivity ? (
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart accessibilityLayer data={activity} margin={{ top: 8, right: 4, left: -20, bottom: 0 }} barCategoryGap={16}>
                  <CartesianGrid stroke="#263247" vertical={false} />
                  <XAxis dataKey="label" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip content={<ActivityTooltip />} cursor={{ fill: "rgba(59,130,246,0.08)" }} />
                  {Object.entries(activityColors).map(([key, color]) => (
                    <Bar key={key} dataKey={key} name={key === "dsa" ? "DSA" : key[0].toUpperCase() + key.slice(1)} fill={color} stackId="activity" radius={[2, 2, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="pf-empty h-[250px]">
              <BookOpen size={20} aria-hidden="true" />
              <p>No activity recorded this week.</p>
              <Link to="/app/dsa" className="mt-1 font-medium text-primary-light hover:text-text">Start a practice session</Link>
            </div>
          )}
        </div>

        <div className="pf-panel">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="pf-panel-title">Today’s study tasks</h2>
              <p className="pf-panel-copy">{totalToday ? `${completedToday} of ${totalToday} complete` : "Tasks scheduled for today"}</p>
            </div>
            <Target size={17} className="text-primary-light" aria-hidden="true" />
          </div>
          {todayTasks.length ? (
            <ul className="mt-4 divide-y divide-bg-border">
              {todayTasks.slice(0, 5).map((task, index) => (
                <li key={`${task.name}-${index}`} className="flex items-start gap-3 py-3 text-sm">
                  <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${task.completed ? "border-primary bg-primary text-bg" : "border-bg-border text-transparent"}`}>
                    <Check size={12} aria-hidden="true" />
                  </span>
                  <span className={task.completed ? "text-text-muted line-through" : "text-text"}>{task.name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="pf-empty mt-4">
              <p>No study tasks scheduled today.</p>
              <Link to="/app/planner" className="mt-1 font-medium text-primary-light hover:text-text">Add a task</Link>
            </div>
          )}
          {todayTasks.length > 5 && (
            <p className="mt-3 text-xs text-text-muted">{todayTasks.length - 5} more tasks in your planner</p>
          )}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="pf-panel">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div>
              <h2 className="pf-panel-title">Recent activity</h2>
              <p className="pf-panel-copy">Updates recorded across your learning workspace.</p>
            </div>
            <Mic size={17} className="text-text-muted" aria-hidden="true" />
          </div>
          {data.recentActivity?.length ? (
            <ul className="divide-y divide-bg-border">
              {data.recentActivity.slice(0, 5).map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4 py-3">
                  <p className="text-sm leading-5 text-text">{item.title}</p>
                  <time className="shrink-0 text-xs text-text-muted">{item.time}</time>
                </li>
              ))}
            </ul>
          ) : (
            <div className="pf-empty mt-4">
              <p>New activity will appear here as you study.</p>
            </div>
          )}
        </div>

        <div className="pf-panel">
          <div className="mb-2">
            <h2 className="pf-panel-title">Continue preparing</h2>
            <p className="pf-panel-copy">Jump back into a part of your preparation.</p>
          </div>
          <div className="mt-2">
            <DashboardLink to="/app/dsa" icon={Code2}>Solve a DSA problem</DashboardLink>
            <DashboardLink to="/app/aptitude" icon={Target}>Practice aptitude</DashboardLink>
            <DashboardLink to="/app/interview" icon={Mic}>Prepare for an interview</DashboardLink>
            <DashboardLink to="/app/planner" icon={CalendarDays}>Plan a study session</DashboardLink>
          </div>
        </div>
      </section>
    </div>
  );
}
