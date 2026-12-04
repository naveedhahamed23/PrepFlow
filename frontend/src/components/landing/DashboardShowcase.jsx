import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight, BarChart3, CalendarDays, Check, Clock3, Code2, Flame, LayoutDashboard, Target,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis } from "recharts";
import BrandWordmark from "../BrandWordmark";

const demoMetrics = {
  dsaProblemsSolved: 128,
  dsaProblemTarget: 150,
  studyStreakDays: 12,
  aptitudeAccuracy: 86,
};

const demoActivity = [
  { day: "Mon", minutes: 155 },
  { day: "Tue", minutes: 140 },
  { day: "Wed", minutes: 175 },
  { day: "Thu", minutes: 0 },
  { day: "Fri", minutes: 170 },
  { day: "Sat", minutes: 235 },
  { day: "Sun", minutes: 0 },
];

const demoTasks = [
  "Complete a DSA practice session",
  "Finish an aptitude practice set",
  "Review the study plan",
];

const demoRecentActivity = [
  { label: "Completed a DSA practice session", category: "DSA" },
  { label: "Finished an aptitude practice set", category: "Aptitude" },
  { label: "Reviewed the study plan", category: "Planner" },
];

const weeklyStudyMinutes = demoActivity.reduce((total, day) => total + day.minutes, 0);
const dsaProgress = (demoMetrics.dsaProblemsSolved / demoMetrics.dsaProblemTarget) * 100;
const weeklyActiveDays = demoActivity.filter((day) => day.minutes > 0).length;
const weeklyStudyTime = `${Math.floor(weeklyStudyMinutes / 60)}h ${weeklyStudyMinutes % 60}m`;

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "DSA Tracker", icon: Code2 },
  { label: "Aptitude", icon: Target },
  { label: "Study Planner", icon: CalendarDays },
  { label: "Analytics", icon: BarChart3 },
];

function SummaryMetric({ icon: Icon, label, value, note, progress }) {
  return (
    <div className="min-w-0 rounded-lg border border-bg-border bg-bg-card/80 p-2.5">
      <div className="flex items-center gap-2 text-xs text-text-muted">
        <Icon size={14} className="shrink-0 text-primary-light" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-2 text-lg font-semibold leading-6 text-text">{value}</p>
      {progress !== undefined && (
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg-hover"
          role="progressbar"
          aria-label="DSA progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
        </div>
      )}
      {note && <p className="mt-1 text-[11px] leading-4 text-text-subtle">{note}</p>}
    </div>
  );
}

function InsightCard({ icon: Icon, label, value, note, progress, reduceMotion }) {
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.45 }}
      className="relative flex h-[168px] min-w-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-bg-card p-4 shadow-[0_16px_34px_-20px_rgba(0,0,0,0.95),0_8px_24px_-18px_rgba(59,130,246,0.35)]"
    >
      <span className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-primary/45 to-transparent" />
      <div className="flex items-center gap-2">
        <Icon size={15} className="shrink-0 text-primary-light" aria-hidden="true" />
        <p className="truncate text-xs font-medium text-text-muted">{label}</p>
      </div>
 <p className="mt-3 flex h-10 shrink-0 items-center justify-center whitespace-nowrap text-center text-xl font-bold leading-none text-white sm:text-2xl">
  {value}
</p>
      <div className="mt-3 h-1.5">
        {progress !== undefined && (
          <div
            className="h-full overflow-hidden rounded-full bg-bg-hover"
            role="progressbar"
            aria-label="DSA progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>
      <p className="mt-2 flex h-8 items-center justify-center text-center text-xs leading-5 text-text-subtle">
  {note}
</p>
    </motion.div>
  );
}

export default function DashboardShowcase() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="mx-auto mt-20 max-w-5xl">
      <h2 className="mx-auto max-w-3xl text-center text-3xl font-bold tracking-tight text-text sm:text-4xl">
        Your entire preparation. One intelligent workspace.
      </h2>

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.65, delay: reduceMotion ? 0 : 0.2 }}
        className="relative isolate mt-10 sm:mt-12"
      >
        <div className="pointer-events-none absolute -left-12 top-8 -z-10 h-72 w-72 rounded-full bg-primary/20 blur-[100px]" />
        <div className="pointer-events-none absolute -right-10 top-1/4 -z-10 h-64 w-64 rounded-full bg-secondary/15 blur-[100px]" />
        <div className="pointer-events-none absolute left-1/2 top-1/3 -z-10 h-56 w-56 -translate-x-1/2 rounded-full bg-cyan-400/10 blur-[100px]" />

        <div aria-hidden="true">
          <div className="relative rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-bg-card/80 p-2 shadow-[0_36px_90px_-40px_rgba(37,99,235,0.44),0_24px_50px_-36px_rgba(0,0,0,0.9)]">
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
            <div className="grid min-h-[280px] overflow-hidden rounded-xl border border-white/10 bg-bg shadow-inner md:grid-cols-[148px_minmax(0,1fr)]">
              <aside className="hidden border-r border-bg-border bg-bg-card/50 p-3 md:flex md:flex-col">
                <div className="mb-5 flex items-center gap-2">
                  <img
                    src="/brand/PrepFlow-icon.png"
                    alt=""
                    className="h-6 w-6 shrink-0 rounded-md object-contain"
                  />
                  <BrandWordmark className="text-xs font-semibold" />
                </div>
                <div className="space-y-1">
                  {navigation.map(({ label, icon: Icon, active }) => (
                    <div
                      key={label}
                      className={`flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium ${
                        active ? "bg-primary/15 text-primary-light" : "text-text-muted"
                      }`}
                    >
                      <Icon size={14} className="shrink-0" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-auto border-t border-bg-border pt-4 text-xs text-text-subtle">
                  Your preparation, in one place
                </div>
              </aside>

              <div className="min-w-0 p-3 sm:p-5">
                <header className="flex flex-col gap-3 border-b border-bg-border pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="pf-eyebrow">Dashboard</p>
                    <h3 className="text-lg font-semibold tracking-tight text-text">Welcome back</h3>
                    <p className="mt-1 max-w-xl text-xs leading-5 text-text-muted">
                      A clear view of your practice, study plan, and recent work.
                    </p>
                  </div>
                  <span className="inline-flex min-h-8 w-fit shrink-0 items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 text-[10px] font-semibold tracking-[0.12em] text-primary-light">
                    DEMO PREVIEW
                  </span>
                </header>

                <div className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-4">
                  <SummaryMetric
                    icon={Code2}
                    label="DSA problems solved"
                    value={demoMetrics.dsaProblemsSolved}
                    note={`${demoMetrics.dsaProblemsSolved} / ${demoMetrics.dsaProblemTarget} target`}
                    progress={dsaProgress}
                  />
                  <SummaryMetric
                    icon={Flame}
                    label="Study streak"
                    value={`${demoMetrics.studyStreakDays} days`}
                    note="Personal consistency"
                  />
                  <SummaryMetric
                    icon={Clock3}
                    label="Weekly study time"
                    value={weeklyStudyTime}
                    note={`${weeklyActiveDays} active days this week`}
                  />
                  <SummaryMetric
                    icon={Target}
                    label="Aptitude accuracy"
                    value={`${demoMetrics.aptitudeAccuracy}%`}
                  />
                </div>

                <div className="mt-3 grid gap-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(240px,0.85fr)]">
                  <section className="pf-panel flex min-w-0 flex-col p-3 sm:p-4">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h4 className="pf-panel-title">Weekly activity</h4>
                        <p className="pf-panel-copy text-xs">Illustrative activity across the week.</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-text">{weeklyStudyTime}</p>
                        <p className="mt-0.5 text-[11px] text-text-subtle">{weeklyActiveDays} active days this week</p>
                      </div>
                    </div>
                    <div className="mt-3 flex min-h-40 min-w-0 flex-1 items-center justify-center" aria-label="Illustrative weekly activity chart">
                      <div className="h-full max-h-64 min-h-40 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart accessibilityLayer data={demoActivity} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap={16}>
                            <CartesianGrid stroke="#263247" vertical={false} />
                            <XAxis dataKey="day" stroke="#64748B" fontSize={10} tickLine={false} axisLine={false} />
                            <Bar dataKey="minutes" fill="#3B82F6" maxBarSize={28} radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </section>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                    <section className="pf-panel min-w-0 p-3 sm:p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h4 className="pf-panel-title">Completed study tasks</h4>
                        </div>
                        <Check size={16} className="shrink-0 text-success" aria-hidden="true" />
                      </div>
                      <ul className="mt-3 divide-y divide-bg-border">
                        {demoTasks.map((task) => (
                          <li key={task} className="flex items-start gap-2.5 py-2 text-xs leading-5 text-text">
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
                              <Check size={10} aria-hidden="true" />
                            </span>
                            {task}
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section className="pf-panel min-w-0 p-3 sm:p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h4 className="pf-panel-title">Recent activity</h4>
                        </div>
                        <ArrowUpRight size={15} className="text-primary-light" aria-hidden="true" />
                      </div>
                      <ul className="mt-3 divide-y divide-bg-border">
                        {demoRecentActivity.map((item) => (
                          <li key={item.label} className="flex items-center justify-between gap-3 py-2 text-xs">
                            <span className="min-w-0 text-text">{item.label}</span>
                            <span className="shrink-0 rounded-full bg-bg-hover px-2 py-1 text-[10px] text-text-muted">
                              {item.category}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <InsightCard
              icon={Code2}
              label="DSA progress"
              value={`${demoMetrics.dsaProblemsSolved} problems solved`}
              note={`${demoMetrics.dsaProblemsSolved} / ${demoMetrics.dsaProblemTarget} target`}
              progress={dsaProgress}
              reduceMotion={reduceMotion}
            />
            <InsightCard
              icon={Flame}
              label="Study streak"
              value={`${demoMetrics.studyStreakDays} days`}
              note="Personal consistency"
              reduceMotion={reduceMotion}
            />
            <InsightCard
              icon={BarChart3}
              label="Weekly activity"
              value={weeklyStudyTime}
              note={`${weeklyActiveDays} active days this week`}
              reduceMotion={reduceMotion}
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
}
