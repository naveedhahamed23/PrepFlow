import { useEffect, useState } from "react";
import {
  Activity as ActivityIcon,
  BookOpenCheck,
  CalendarCheck2,
  ChartNoAxesCombined,
  Clock3,
  Code2,
  RotateCcw,
  Target,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import AnalyticsHeader from "../components/analytics/AnalyticsHeader";
import analyticsService from "../services/analyticsService";

const PANEL = "pf-panel min-w-0 transition-colors hover:border-primary/30";
const APP_TIME_ZONE = "Asia/Kolkata";
const CHART_COLORS = ["#3B82F6", "#60A5FA", "#2563EB", "#93C5FD", "#1D4ED8", "#BFDBFE"];
const DIFFICULTY_COLORS = {
  easy: "#34D399",
  medium: "#60A5FA",
  hard: "#F59E0B",
};
const AXIS_COLOR = "#94A3B8";
const GRID_COLOR = "#263247";

function formatNumber(value) {
  return Number(value ?? 0).toLocaleString();
}

function dateFromValue(value) {
  if (typeof value !== "string") return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value, options = { month: "short", day: "numeric", year: "numeric" }) {
  const date = dateFromValue(value);
  return date ? date.toLocaleDateString(undefined, options) : value || "Date unavailable";
}

function formatAxisDate(value) {
  return formatDate(value, { month: "short", day: "numeric" });
}

function formatTooltipLabel(value) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return formatDate(value, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }
  return value;
}

function getDailySeries(values = [], activityTrend = []) {
  const countsByDate = new Map(values.map((item) => [item.date, item.count]));
  const dates = activityTrend.length
    ? activityTrend.map((point) => point.date)
    : values.map((point) => point.date);
  return dates.map((date) => ({ date, count: countsByDate.get(date) || 0 }));
}

function getWeeklySeries(dailySeries) {
  const weeks = [];
  for (let index = 0; index < dailySeries.length; index += 7) {
    const days = dailySeries.slice(index, index + 7);
    if (!days.length) continue;
    weeks.push({
      date: days[0].date,
      label: `${formatAxisDate(days[0].date)} – ${formatAxisDate(days[days.length - 1].date)}`,
      count: days.reduce((total, day) => total + day.count, 0),
    });
  }
  return weeks;
}

function getActivityGroups(items) {
  const groups = [];
  const groupsByDate = new Map();
  items.forEach((item) => {
    const date = item.createdAt ? dateFromValue(item.createdAt) : null;
    const dateParts = date
      ? Object.fromEntries(new Intl.DateTimeFormat("en-US", {
        timeZone: APP_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(date).map((part) => [part.type, part.value]))
      : null;
    const key = dateParts
      ? `${dateParts.year}-${dateParts.month}-${dateParts.day}`
      : "date-unavailable";
    let group = groupsByDate.get(key);
    if (!group) {
      group = {
        key,
        label: date
          ? date.toLocaleDateString("en-US", {
            timeZone: APP_TIME_ZONE,
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })
          : "Date unavailable",
        items: [],
      };
      groupsByDate.set(key, group);
      groups.push(group);
    }
    group.items.push({ ...item, date });
  });
  return groups;
}

function getActivityModule(type) {
  if (type === "DSA_SOLVED") return "DSA Tracker";
  if (type === "STUDY_TASK_COMPLETED") return "Study Planner";
  return "Learning activity";
}

function Empty({ children }) {
  return (
    <div role="status" className="pf-empty min-h-40">
      {children}
    </div>
  );
}

function SectionHeading({ id, title, description }) {
  return (
    <div>
      <h2 id={id} className="text-xl font-semibold tracking-tight text-white sm:text-2xl">{title}</h2>
      {description && <p className="mt-1 text-sm leading-5 text-text-muted">{description}</p>}
    </div>
  );
}

function DashboardSection({ id, title, description, children }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-4">
      <SectionHeading id={`${id}-heading`} title={title} description={description} />
      {children}
    </section>
  );
}

function PanelHeading({ title, description, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="pf-panel-title">{title}</h3>
        {description && <p className="pf-panel-copy">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function ProgressBar({ value, label }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="pf-progress-track mt-3"
    >
      <div className="pf-progress-fill" style={{ width: `${value}%` }} />
    </div>
  );
}

function StatCard({ title, value, detail, icon: Icon, progress, progressLabel }) {
  return (
    <article className={`${PANEL} p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-3">
        <p className="pf-data-label">{title}</p>
        {Icon && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-primary/20 bg-primary/10 text-primary-light">
            <Icon size={18} aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="pf-data-value text-3xl">{value}</p>
      <p className="mt-1 text-xs leading-5 text-text-muted">{detail}</p>
      {progress !== undefined && progress !== null && (
        <ProgressBar value={progress} label={progressLabel} />
      )}
    </article>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-[#263247] bg-[#080B12] px-3 py-2 text-xs text-white shadow-xl">
      <p className="mb-1 font-medium text-text-muted">{formatTooltipLabel(label)}</p>
      {payload.map((item, index) => (
        <p key={`${item.dataKey}-${index}`} className="leading-5">
          <span style={{ color: item.color || item.fill }}>{item.name || item.dataKey}</span>
          {": "}
          <span className="font-semibold tabular-nums">{formatNumber(item.value)}</span>
        </p>
      ))}
    </div>
  );
}

function ChartAxis({ dataKey, interval = "preserveStartEnd" }) {
  return (
    <XAxis
      dataKey={dataKey}
      interval={interval}
      tickFormatter={formatAxisDate}
      tick={{ fill: AXIS_COLOR, fontSize: 11 }}
      tickLine={false}
      axisLine={false}
      minTickGap={20}
    />
  );
}

function ChartLegend() {
  return <Legend formatter={(value) => <span className="text-xs text-text-muted">{value}</span>} />;
}

function ActivityHistory({ items }) {
  const groups = getActivityGroups(items);
  if (!groups.length) return <Empty>No recorded DSA solves or study task completions in this activity window.</Empty>;

  return (
    <div className="max-h-[27rem] space-y-5 overflow-y-auto pr-1">
      {groups.map((group) => (
        <section key={group.key} aria-label={group.label}>
          <h4 className="mb-2 border-b border-bg-border pb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
            {group.label}
          </h4>
          <ul className="space-y-2">
            {group.items.map((item) => {
              const isDsa = item.type === "DSA_SOLVED";
              const Icon = isDsa ? Code2 : CalendarCheck2;
              return (
                <li key={item.id} className="flex min-w-0 items-start gap-3 rounded-md border border-bg-border bg-bg-base/50 p-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-bg-hover text-primary-light">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium leading-5 text-white">{item.title}</p>
                    <p className="mt-1 text-xs text-text-muted">{getActivityModule(item.type)}</p>
                  </div>
                  <time
                    className="shrink-0 pt-0.5 text-xs tabular-nums text-text-muted"
                    dateTime={item.createdAt || undefined}
                  >
                    {item.date
                      ? item.date.toLocaleTimeString("en-US", {
                        timeZone: APP_TIME_ZONE,
                        hour: "numeric",
                        minute: "2-digit",
                      })
                      : "Time unavailable"}
                  </time>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function TopicProgress({ topics }) {
  const trackedTopics = topics.filter((topic) => topic.tracked > 0);
  if (!trackedTopics.length) return <Empty>No DSA topics are tracked yet.</Empty>;

  const rankedTopics = [...trackedTopics].sort((a, b) => (
    (b.solved / b.tracked) - (a.solved / a.tracked)
      || b.solved - a.solved
      || a.topic.localeCompare(b.topic)
  ));
  const strongest = rankedTopics[0];
  const needsPractice = rankedTopics[rankedTopics.length - 1];

  return (
    <div>
      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <p className="rounded-md border border-bg-border bg-bg-base/50 px-3 py-2 text-xs leading-5 text-text-muted">
          Strongest: <span className="font-semibold text-white">{strongest.topic}</span>
          {" · "}
          {Math.round((strongest.solved / strongest.tracked) * 100)}%
        </p>
        <p className="rounded-md border border-bg-border bg-bg-base/50 px-3 py-2 text-xs leading-5 text-text-muted">
          Practice next: <span className="font-semibold text-white">{needsPractice.topic}</span>
          {" · "}
          {Math.round((needsPractice.solved / needsPractice.tracked) * 100)}%
        </p>
      </div>
      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
        {topics.map((topic) => {
          const progress = topic.tracked
            ? Math.round((topic.solved / topic.tracked) * 100)
            : 0;
          return (
            <div key={topic.topic} className="rounded-md border border-bg-border bg-bg-base/50 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="min-w-0 break-words text-sm font-medium text-white">{topic.topic}</span>
                <span className="shrink-0 text-xs tabular-nums text-text-muted">
                  {formatNumber(topic.solved)} / {formatNumber(topic.tracked)}
                  {" · "}
                  {progress}%
                </span>
              </div>
              <ProgressBar value={progress} label={`${topic.topic} solved progress`} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CategoryInsights({ study }) {
  const category = [...study.categories].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))[0];
  const completionRate = study.totalTasks
    ? Math.round((study.completedTasks / study.totalTasks) * 100)
    : 0;
  return (
    <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
      <p className="rounded-md border border-bg-border bg-bg-base/50 px-3 py-2 text-xs leading-5 text-text-muted">
        Planner completion: <span className="font-semibold text-white">{completionRate}%</span>
        {" · "}
        {formatNumber(study.completedTasks)} of {formatNumber(study.totalTasks)} saved tasks
      </p>
      <p className="rounded-md border border-bg-border bg-bg-base/50 px-3 py-2 text-xs leading-5 text-text-muted">
        Most active category:{" "}
        <span className="font-semibold text-white">{category ? category.name : "No tasks yet"}</span>
      </p>
    </div>
  );
}

export default function Analytics() {
  const [timeRange, setTimeRange] = useState("30d");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [studyGranularity, setStudyGranularity] = useState("day");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const result = await analyticsService.getAnalytics(timeRange, controller.signal);
        if (active) setData(result);
      } catch {
        if (active) {
          setData(null);
          setError("Analytics could not be loaded. Check your connection and try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [timeRange, retry]);

  const dsa = data?.dsa;
  const study = data?.study;
  const activityTrend = data?.activityTrend || [];
  const dsaTrend = dsa ? getDailySeries(dsa.solvedByDate || [], activityTrend) : [];
  const studyTrend = study ? getDailySeries(study.completedByDate || [], activityTrend) : [];
  const studyChartData = studyGranularity === "week"
    ? getWeeklySeries(studyTrend)
    : studyTrend;
  const hasStudyActivity = studyTrend.some((point) => point.count > 0);
  const activityWindow = data
    ? `${formatDate(data.rangeStart)} – ${formatDate(data.rangeEnd)}`
    : "";
  const taskCompletionRate = study?.totalTasks
    ? Math.round((study.completedTasks / study.totalTasks) * 100)
    : 0;
  const dsaSolveRate = dsa?.totalTracked
    ? Math.round((dsa.solved / dsa.totalTracked) * 100)
    : 0;
  const difficulty = dsa?.difficulty || [];
  const topics = dsa?.topics || [];
  const categories = study?.categories || [];

  return (
    <div className="pf-page space-y-8">
      <AnalyticsHeader timeRange={timeRange} setTimeRange={setTimeRange} />

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-md border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-100 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setRetry((current) => current + 1)}
            className="pf-control min-h-10 w-full border-rose-400/40 text-rose-100 hover:bg-rose-500/10 sm:w-auto"
          >
            <RotateCcw size={15} aria-hidden="true" />
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div role="status" className={`${PANEL} py-12 text-center text-sm text-text-muted`}>
          Loading analytics…
        </div>
      ) : data && (
        <>
          <p className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-bg-border bg-bg-card px-3 py-2 text-xs text-text-muted">
            <ActivityIcon size={15} className="shrink-0 text-primary-light" aria-hidden="true" />
            <span>Selected activity window</span>
            <span className="font-semibold tabular-nums text-white">{activityWindow}</span>
            <span className="text-text-subtle">· overview totals are all-time</span>
          </p>

          <DashboardSection
            id="overview"
            title="Overview"
            description="All-time snapshots from your saved DSA problems and Study Planner tasks."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="DSA problems solved"
                value={formatNumber(dsa.solved)}
                detail={`${formatNumber(dsa.solved)} solved of ${formatNumber(dsa.totalTracked)} tracked · ${dsaSolveRate}% solve rate`}
                icon={Code2}
                progress={dsa.totalTracked ? dsaSolveRate : null}
                progressLabel="DSA solve rate"
              />
              <StatCard
                title="Revisions due"
                value={formatNumber(dsa.revisionDue)}
                detail={`Due by ${formatDate(data.rangeEnd)}`}
                icon={RotateCcw}
              />
              <StatCard
                title="Study tasks completed"
                value={formatNumber(study.completedTasks)}
                detail={`${formatNumber(study.completedTasks)} of ${formatNumber(study.totalTasks)} saved tasks · ${taskCompletionRate}% complete`}
                icon={BookOpenCheck}
                progress={study.totalTasks ? taskCompletionRate : null}
                progressLabel="Study task completion rate"
              />
              <StatCard
                title="Completed task duration"
                value={`${formatNumber(study.completedTaskMinutes)} min`}
                detail="Scheduled duration of completed tasks, not Focus Mode time"
                icon={Clock3}
              />
            </div>
          </DashboardSection>

          <DashboardSection
            id="dsa-performance"
            title="DSA performance"
            description={`${formatNumber(dsa.solved)} solved of ${formatNumber(dsa.totalTracked)} tracked problems · difficulty and topic totals are all-time.`}
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section className={PANEL}>
                <PanelHeading
                  title="DSA solves over time"
                  description="Saved solved dates in the selected window; zero-activity days are retained."
                />
                {dsa.solvedByDate?.some((point) => point.count > 0) ? (
                  <div className="h-64 min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dsaTrend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                        <CartesianGrid stroke={GRID_COLOR} vertical={false} />
                        <ChartAxis dataKey="date" />
                        <YAxis allowDecimals={false} tick={{ fill: AXIS_COLOR, fontSize: 11 }} tickLine={false} axisLine={false} />
                        <Tooltip content={<ChartTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="count"
                          name="Solved"
                          stroke="#60A5FA"
                          fill="#3B82F6"
                          fillOpacity={0.2}
                          activeDot={{ r: 4, strokeWidth: 0 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : <Empty>No dated DSA solves in this time window.</Empty>}
              </section>

              <section className={PANEL}>
                <PanelHeading
                  title="Difficulty distribution"
                  description="All-time solved problems grouped by saved difficulty."
                />
                {difficulty.length ? (
                  <div className="h-64 min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={difficulty}
                          dataKey="count"
                          nameKey="name"
                          innerRadius={56}
                          outerRadius={88}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {difficulty.map((slice, index) => (
                            <Cell
                              key={slice.name}
                              fill={DIFFICULTY_COLORS[slice.name.toLowerCase()] || CHART_COLORS[index % CHART_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                        <ChartLegend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : <Empty>No solved DSA problems to group by difficulty yet.</Empty>}
              </section>

              <section className={`${PANEL} lg:col-span-2`}>
                <PanelHeading
                  title="Topic progress"
                  description="Solved and tracked problems by topic, with rates based on saved problem records."
                  action={<span className="inline-flex items-center gap-1.5 text-xs text-text-muted"><Target size={14} aria-hidden="true" /> All-time</span>}
                />
                <TopicProgress topics={topics} />
              </section>
            </div>
          </DashboardSection>

          <DashboardSection
            id="study-productivity"
            title="Study productivity"
            description="Planner completions and scheduled task duration are separate from Focus Mode sessions."
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section className={PANEL}>
                <PanelHeading
                  title={studyGranularity === "week" ? "Weekly study task completions" : "Daily study task completions"}
                  description="Completion events in the selected window; empty days remain visible."
                  action={(
                    <div className="flex items-center gap-1" aria-label="Study completion chart interval">
                      {["day", "week"].map((interval) => (
                        <button
                          key={interval}
                          type="button"
                          aria-pressed={studyGranularity === interval}
                          onClick={() => setStudyGranularity(interval)}
                          className={`min-h-9 rounded-md border px-3 text-xs font-medium capitalize transition-colors ${
                            studyGranularity === interval
                              ? "border-primary/50 bg-primary/15 text-white"
                              : "border-bg-border text-text-muted hover:bg-bg-hover hover:text-white"
                          }`}
                        >
                          {interval}
                        </button>
                      ))}
                    </div>
                  )}
                />
                {hasStudyActivity ? (
                  <div className="h-64 min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={studyChartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                        <CartesianGrid stroke={GRID_COLOR} vertical={false} />
                        <XAxis
                          dataKey={studyGranularity === "week" ? "label" : "date"}
                          interval="preserveStartEnd"
                          tickFormatter={studyGranularity === "week" ? undefined : formatAxisDate}
                          tick={{ fill: AXIS_COLOR, fontSize: 11 }}
                          tickLine={false}
                          axisLine={false}
                          minTickGap={20}
                        />
                        <YAxis allowDecimals={false} tick={{ fill: AXIS_COLOR, fontSize: 11 }} tickLine={false} axisLine={false} />
                        <Tooltip content={<ChartTooltip />} />
                        <Bar dataKey="count" name="Completed" fill="#60A5FA" radius={[4, 4, 0, 0]} maxBarSize={28} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : <Empty>No study completion events in this time window.</Empty>}
              </section>

              <section className={PANEL}>
                <PanelHeading
                  title="Study task categories"
                  description="Saved Study Planner tasks grouped by category."
                />
                <CategoryInsights study={study} />
                {categories.length ? (
                  <div className="h-64 min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={categories}
                        layout="vertical"
                        margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                      >
                        <CartesianGrid stroke={GRID_COLOR} horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={{ fill: AXIS_COLOR, fontSize: 11 }} tickLine={false} axisLine={false} />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={104}
                          tick={{ fill: AXIS_COLOR, fontSize: 11 }}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(value) => value.length > 16 ? `${value.slice(0, 15)}…` : value}
                        />
                        <Tooltip content={<ChartTooltip />} />
                        <Bar dataKey="count" name="Tasks" radius={[0, 4, 4, 0]} maxBarSize={24}>
                          {categories.map((category, index) => (
                            <Cell key={category.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : <Empty>No saved Study Planner tasks yet.</Empty>}
              </section>
            </div>
          </DashboardSection>

          <DashboardSection
            id="activity-history"
            title="Activity history"
            description="Recorded DSA solve and completed-task events for the selected activity window."
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section className={PANEL}>
                <PanelHeading
                  title="Recent activity"
                  description="Named entries come from saved problem titles and task completion metadata."
                />
                <ActivityHistory items={data.recentActivity || []} />
              </section>

              <section className={PANEL}>
                <PanelHeading
                  title="Activity trend"
                  description="Daily DSA solves and planner completions, including zero-activity days."
                  action={<ChartNoAxesCombined size={17} className="mt-1 text-text-muted" aria-hidden="true" />}
                />
                {activityTrend.some((point) => point.dsaSolved || point.studyTasksCompleted) ? (
                  <div className="h-72 min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={activityTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                        <CartesianGrid stroke={GRID_COLOR} vertical={false} />
                        <ChartAxis dataKey="date" />
                        <YAxis allowDecimals={false} tick={{ fill: AXIS_COLOR, fontSize: 11 }} tickLine={false} axisLine={false} />
                        <Tooltip content={<ChartTooltip />} />
                        <ChartLegend />
                        <Bar dataKey="dsaSolved" name="DSA solved" fill="#3B82F6" radius={[3, 3, 0, 0]} maxBarSize={22} />
                        <Bar dataKey="studyTasksCompleted" name="Tasks completed" fill="#60A5FA" radius={[3, 3, 0, 0]} maxBarSize={22} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : <Empty>No DSA or study activity in this time window.</Empty>}
              </section>
            </div>
          </DashboardSection>
        </>
      )}
    </div>
  );
}
