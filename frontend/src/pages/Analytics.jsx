import { useCallback, useEffect, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import AnalyticsHeader from "../components/analytics/AnalyticsHeader";
import analyticsService from "../services/analyticsService";

const PANEL = "pf-panel min-w-0";
const COLORS = ["#3B82F6", "#60A5FA", "#2563EB", "#93C5FD", "#1D4ED8", "#BFDBFE"];

function Empty({ children }) {
  return <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed border-[#1E2D45] px-4 text-center text-sm text-text-muted">{children}</div>;
}

function Stat({ title, value, detail }) {
  return (
    <div className={PANEL}>
      <p className="text-xs text-text-muted">{title}</p>
      <p className="mt-2 text-2xl font-bold text-white">{value}</p>
      <p className="mt-1 text-xs text-text-muted">{detail}</p>
    </div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return <div className="rounded-lg border border-[#1E2D45] bg-[#070C16] px-3 py-2 text-xs text-white shadow-xl">
    <p className="mb-1 text-text-muted">{label}</p>
    {payload.map((item) => <p key={item.dataKey}>{item.name}: {item.value}</p>)}
  </div>;
}

export default function Analytics() {
  const [timeRange, setTimeRange] = useState("30d");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await analyticsService.getAnalytics(timeRange));
    } catch {
      setError("We couldn’t load your analytics. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => { load(); }, [load]);

  const dsa = data?.dsa;
  const study = data?.study;
  const activityTrend = data?.activityTrend || [];
  const dateRange = data ? `${data.rangeStart} to ${data.rangeEnd}` : "";

  return (
    <div className="pf-page">
      <AnalyticsHeader timeRange={timeRange} setTimeRange={setTimeRange} />

      {error && <div role="alert" className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200"><span>{error}</span><button onClick={load} className="font-semibold underline">Try again</button></div>}

      {loading ? <div className={`${PANEL} py-12 text-center text-sm text-text-muted`}>Loading your analytics…</div> : data && <>
        <p className="text-xs text-text-muted">Activity window: {dateRange}</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat title="DSA problems solved" value={dsa.solved} detail={`${dsa.totalTracked} tracked problems`} />
          <Stat title="Revisions due" value={dsa.revisionDue} detail="Based on your saved revision dates" />
          <Stat title="Study tasks completed" value={study.completedTasks} detail={`${study.totalTasks} saved tasks`} />
          <Stat title="Completed task duration" value={`${study.completedTaskMinutes} min`} detail="Scheduled duration, not a focus timer total" />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className={PANEL}>
            <h2 className="text-base font-bold text-white">DSA solves over time</h2>
            <p className="mb-4 text-xs text-text-muted">Dates come from your saved solved records.</p>
            {dsa.solvedByDate.length ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><AreaChart data={dsa.solvedByDate} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}><CartesianGrid stroke="#263247" vertical={false} /><XAxis dataKey="date" stroke="#64748B" fontSize={10} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} stroke="#64748B" fontSize={10} tickLine={false} axisLine={false} /><Tooltip content={<ChartTooltip />} /><Area type="monotone" dataKey="count" name="Solved" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.18} /></AreaChart></ResponsiveContainer></div> : <Empty>No dated DSA solves in this time window.</Empty>}
          </section>

          <section className={PANEL}>
            <h2 className="text-base font-bold text-white">Difficulty distribution</h2>
            <p className="mb-4 text-xs text-text-muted">Solved problems by saved difficulty.</p>
            {dsa.difficulty.length ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={dsa.difficulty} dataKey="count" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={3}>{dsa.difficulty.map((slice, i) => <Cell key={slice.name} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip content={<ChartTooltip />} /></PieChart></ResponsiveContainer></div> : <Empty>No DSA activity yet.</Empty>}
          </section>

          <section className={PANEL}>
            <h2 className="text-base font-bold text-white">Topic progress</h2>
            <p className="mb-4 text-xs text-text-muted">Tracked and solved counts by DSA topic.</p>
            {dsa.topics.length ? <div className="max-h-64 space-y-3 overflow-y-auto pr-1">{dsa.topics.map((topic) => <div key={topic.topic} className="rounded-lg border border-[#1E2D45] bg-[#070C16]/60 p-3"><div className="flex justify-between gap-3 text-xs"><span className="truncate font-semibold text-white">{topic.topic}</span><span className="shrink-0 text-text-muted">{topic.solved} solved / {topic.tracked} tracked</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#162238]"><div className="h-full rounded-full bg-blue-500" style={{ width: `${topic.tracked ? Math.round(topic.solved / topic.tracked * 100) : 0}%` }} /></div></div>)}</div> : <Empty>No DSA topics tracked yet.</Empty>}
          </section>

          <section className={PANEL}>
            <h2 className="text-base font-bold text-white">Study task completions</h2>
            <p className="mb-4 text-xs text-text-muted">Completion events in the selected time window.</p>
            {study.completedByDate.length ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={study.completedByDate} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}><CartesianGrid stroke="#263247" vertical={false} /><XAxis dataKey="date" stroke="#64748B" fontSize={10} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} stroke="#64748B" fontSize={10} tickLine={false} axisLine={false} /><Tooltip content={<ChartTooltip />} /><Bar dataKey="count" name="Completed" fill="#60A5FA" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div> : <Empty>No study completion events in this time window.</Empty>}
          </section>

          <section className={PANEL}>
            <h2 className="text-base font-bold text-white">Study task categories</h2>
            <p className="mb-4 text-xs text-text-muted">Saved task counts by category.</p>
            {study.categories.length ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={study.categories} layout="vertical" margin={{ top: 8, right: 12, left: 8, bottom: 0 }}><CartesianGrid stroke="#263247" horizontal={false} /><XAxis type="number" allowDecimals={false} stroke="#64748B" fontSize={10} tickLine={false} axisLine={false} /><YAxis type="category" dataKey="name" width={92} stroke="#64748B" fontSize={10} tickLine={false} axisLine={false} /><Tooltip content={<ChartTooltip />} /><Bar dataKey="count" name="Tasks" fill="#60A5FA" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div> : <Empty>No study tasks yet.</Empty>}
          </section>

          <section className={PANEL}>
            <h2 className="text-base font-bold text-white">Recent activity</h2>
            <p className="mb-4 text-xs text-text-muted">Recorded DSA solves and completed study tasks.</p>
            {data.recentActivity.length ? <div className="space-y-2">{data.recentActivity.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#1E2D45] bg-[#070C16]/60 p-3"><span className="text-sm text-white">{item.title}</span><time className="shrink-0 text-xs text-text-muted">{item.createdAt ? new Date(item.createdAt).toLocaleString() : ""}</time></div>)}</div> : <Empty>No activity recorded yet.</Empty>}
          </section>
        </div>

        <section className={PANEL}>
          <h2 className="text-base font-bold text-white">Activity trend</h2>
          <p className="mb-4 text-xs text-text-muted">Recorded DSA solves and task completion events by day.</p>
          {activityTrend.some((point) => point.dsaSolved || point.studyTasksCompleted) ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={activityTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}><CartesianGrid stroke="#263247" vertical={false} /><XAxis dataKey="date" interval="preserveStartEnd" stroke="#64748B" fontSize={10} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} stroke="#64748B" fontSize={10} tickLine={false} axisLine={false} /><Tooltip content={<ChartTooltip />} /><Bar dataKey="dsaSolved" name="DSA solved" fill="#3B82F6" radius={[3, 3, 0, 0]} /><Bar dataKey="studyTasksCompleted" name="Tasks completed" fill="#60A5FA" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div> : <Empty>No DSA or study activity in this time window.</Empty>}
        </section>
      </>}
    </div>
  );
}
