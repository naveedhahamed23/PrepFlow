import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, BookOpen, Brain, Calculator, CheckCircle2, Clock3, FileText, Hash, Puzzle, Search, Target, Users } from "lucide-react";
import { ChartCard } from "../components/ui/Card";
import { SkeletonCard } from "../components/ui/Skeleton";
import { useFetch } from "../hooks/useFetch";
import aptitudeService from "../services/aptitudeService";
import { difficultyColor } from "../utils/format";

const icons = { Calculator, Brain, BookOpen, BarChart3, PuzzlePiece: Puzzle, Hash, Users, FileText };

function Metric({ icon: Icon, label, value, detail }) {
  return (
    <div className="pf-panel">
      <div className="flex items-center justify-between gap-3">
        <p className="pf-data-label">{label}</p>
        <Icon size={16} className="text-primary-light" aria-hidden="true" />
      </div>
      <p className="pf-data-value">{value}</p>
      <p className="mt-1 text-sm text-text-muted">{detail}</p>
    </div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-bg-border bg-bg-card px-3 py-2 text-xs text-text">
      <p className="mb-1 text-text-muted">{label}</p>
      <p>{payload[0].value}% accuracy</p>
    </div>
  );
}

export default function Aptitude() {
  const { data: topics, loading, error: topicsError, refetch: refetchTopics } = useFetch(() => aptitudeService.getTopics(), []);
  const { data: analytics, error: analyticsError, refetch: refetchAnalytics } = useFetch(() => aptitudeService.getAnalytics(), []);
  const { data: summary, error: summaryError, refetch: refetchSummary } = useFetch(() => aptitudeService.getSummary(), []);
  const [category, setCategory] = useState("All topics");
  const [query, setQuery] = useState("");
  const [sortByProgress, setSortByProgress] = useState(false);

  const categories = useMemo(
    () => ["All topics", ...new Set((topics || []).map((topic) => topic.category).filter(Boolean))],
    [topics]
  );

  const visibleTopics = useMemo(() => {
    const filtered = (topics || []).filter((topic) => {
      const matchesCategory = category === "All topics" || topic.category === category;
      const matchesQuery = topic.name.toLowerCase().includes(query.trim().toLowerCase());
      return matchesCategory && matchesQuery;
    });
    return sortByProgress
      ? [...filtered].sort((a, b) => (b.total ? b.completed / b.total : 0) - (a.total ? a.completed / a.total : 0))
      : filtered;
  }, [category, query, sortByProgress, topics]);

  const attempted = summary?.questionsAttempted ?? 0;
  const accuracy = summary?.averageAccuracy ?? 0;
  const minutes = summary?.studyMinutes ?? 0;
  const errorMessage = topicsError || analyticsError || summaryError;
  const retry = () => Promise.all([refetchTopics(), refetchAnalytics(), refetchSummary()]);

  return (
    <div className="pf-page">
      <header className="pf-page-header">
        <div>
          <p className="pf-eyebrow">Learning workspace / Quantitative practice</p>
          <h1 className="pf-page-title">Aptitude</h1>
          <p className="pf-page-lead">Review your saved practice topics and accuracy by category.</p>
        </div>
      </header>

      {errorMessage && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          <span>Your aptitude data could not be loaded.</span>
          <button type="button" className="pf-control" onClick={retry}>Retry aptitude data</button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading aptitude data" aria-busy="true">
          {Array.from({ length: 3 }, (_, index) => <SkeletonCard key={index} />)}
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Metric icon={Target} label="Questions completed" value={attempted.toLocaleString()} detail="Recorded across saved topics" />
            <Metric icon={CheckCircle2} label="Average accuracy" value={topics?.length ? `${accuracy}%` : "—"} detail={topics?.length ? "Average across your topics" : "No topics recorded yet"} />
            <Metric icon={Clock3} label="Tracked study time" value={minutes ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : "—"} detail={minutes ? "Time recorded by aptitude practice" : "Practice time is not tracked yet"} />
          </section>

          <section className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.65fr)]">
            <ChartCard title="Accuracy by category" subtitle="Calculated from your saved aptitude topics" className="min-h-[280px] p-5">
              {analytics?.length ? (
                <div className="h-[220px]" role="img" aria-label="Bar chart showing accuracy by aptitude category">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart accessibilityLayer data={analytics} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid stroke="#263247" vertical={false} />
                      <XAxis dataKey="topic" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 100]} stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(59,130,246,0.08)" }} />
                      <Bar dataKey="accuracy" name="Accuracy" fill="#3B82F6" maxBarSize={48} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="pf-empty h-[220px]">
                  <BarChart3 size={20} aria-hidden="true" />
                  <p>Category accuracy appears after you add aptitude topics.</p>
                </div>
              )}
            </ChartCard>

            <section className="pf-panel flex flex-col justify-between gap-5">
              <div>
                <p className="pf-eyebrow">Practice status</p>
                <h2 className="pf-panel-title">Question practice is not connected</h2>
                <p className="pf-panel-copy">This workspace currently tracks topic totals and accuracy. Timed tests and question sets are not available here yet.</p>
              </div>
              <div className="border-t border-bg-border pt-4 text-sm leading-6 text-text-muted">
                Saved topic progress stays available below. No practice results are generated until a question set is connected.
              </div>
            </section>
          </section>

          <section>
            <div className="mb-4 flex flex-col gap-4 border-b border-bg-border pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="pf-panel-title">Aptitude topics</h2>
                <p className="pf-panel-copy">{topics?.length ? `${topics.length} saved topics` : "No topics have been saved yet."}</p>
              </div>
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
                <label className="flex min-h-10 items-center gap-2 rounded-md border border-bg-border bg-bg-card px-3">
                  <Search size={15} className="text-text-muted" aria-hidden="true" />
                  <span className="sr-only">Search aptitude topics</span>
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search topics"
                    className="min-w-0 bg-transparent text-sm text-text placeholder:text-text-muted focus:outline-none"
                  />
                </label>
                <button type="button" className="pf-control" aria-pressed={sortByProgress} onClick={() => setSortByProgress((value) => !value)}>
                  {sortByProgress ? "Highest progress" : "Sort by progress"}
                </button>
              </div>
            </div>

            {categories.length > 1 && (
              <div className="mb-5 flex gap-2 overflow-x-auto pb-1" aria-label="Filter aptitude topics">
                {categories.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategory(item)}
                    aria-pressed={category === item}
                    className={`min-h-10 shrink-0 rounded-md border px-3 text-sm transition-colors ${category === item ? "border-primary/50 bg-primary/10 text-primary-light" : "border-bg-border text-text-muted hover:bg-bg-hover hover:text-text"}`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            {visibleTopics.length ? (
              <div className="divide-y divide-bg-border border-y border-bg-border">
                {visibleTopics.map((topic) => {
                  const Icon = icons[topic.icon] || Calculator;
                  const progress = topic.total ? Math.min(100, Math.round((topic.completed / topic.total) * 100)) : 0;
                  return (
                    <article key={topic.id} className="grid gap-4 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(180px,0.7fr)] sm:items-center">
                      <div className="flex min-w-0 items-start gap-3">
                        <Icon size={18} className="mt-0.5 shrink-0 text-primary-light" aria-hidden="true" />
                        <div className="min-w-0">
                          <h3 className="font-medium text-text">{topic.name}</h3>
                          <p className="mt-1 text-sm text-text-muted">{topic.category} · <span className={difficultyColor[topic.difficulty]}>{topic.difficulty}</span></p>
                        </div>
                      </div>
                      <div>
                        <div className="mb-2 flex justify-between gap-3 text-sm">
                          <span className="text-text-muted">{topic.completed} of {topic.total} questions recorded</span>
                          <span className="font-medium tabular-nums text-text">{progress}%</span>
                        </div>
                        <div className="pf-progress-track" role="progressbar" aria-label={`${topic.name} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
                          <div className="pf-progress-fill" style={{ width: `${progress}%` }} />
                        </div>
                        <p className="mt-2 text-xs text-text-muted">{topic.accuracy}% recorded accuracy</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="pf-empty">
                <BookOpen size={20} aria-hidden="true" />
                <p>{topics?.length ? "No topics match these filters." : "Saved aptitude topics will appear here."}</p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
