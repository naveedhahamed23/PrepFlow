import { useFetch } from "../../hooks/useFetch";
import { Link } from "react-router-dom";
import aptitudeService from "../../services/aptitudeService";

function Empty({ children }) {
  return <div className="pf-empty min-h-28">{children}</div>;
}

function AccuracyRows({ title, description, rows }) {
  return (
    <section className="pf-panel">
      <h2 className="pf-panel-title">{title}</h2>
      <p className="pf-panel-copy">{description}</p>
      {rows?.length ? (
        <div className="mt-5 space-y-4">
          {rows.map((row) => (
            <div key={row.name}>
              <div className="mb-1.5 flex justify-between gap-3 text-sm">
                <span className="truncate text-text">{row.name}</span>
                <span className="shrink-0 tabular-nums text-text-muted">
                  {row.accuracy}% - {row.questionsAttempted} answered
                </span>
              </div>
              <div className="pf-progress-track" role="progressbar" aria-label={`${row.name} accuracy`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={row.accuracy}>
                <div className="pf-progress-fill" style={{ width: `${row.accuracy}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : <div className="mt-4"><Empty>No completed question answers to show yet.</Empty></div>}
    </section>
  );
}

export default function AptitudeActivity() {
  const { data, loading, error, refetch } = useFetch(
    (signal) => aptitudeService.getAnalytics(signal),
    [],
  );

  if (loading) {
    return <div className="pf-panel h-56 animate-pulse" aria-label="Loading aptitude activity" aria-busy="true" />;
  }
  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
        <span>Aptitude history and progress could not be loaded.</span>
        <button type="button" className="pf-control" onClick={refetch}>Retry activity</button>
      </div>
    );
  }

  const recentAttempts = data?.recentAttempts || [];
  const improvement = data?.improvement || [];

  return (
    <section className="space-y-5" aria-label="Aptitude progress and history">
      <div className="grid gap-4 lg:grid-cols-3">
        <AccuracyRows title="Category performance" description="Accuracy from submitted and expired tests." rows={data?.categories} />
        <AccuracyRows title="Topic progress" description="Correct answers across each practiced topic." rows={data?.topics} />
        <AccuracyRows title="Difficulty performance" description="Results grouped by question difficulty." rows={data?.difficulties} />
      </div>

      <section className="pf-panel" aria-labelledby="aptitude-trend-heading">
        <h2 id="aptitude-trend-heading" className="pf-panel-title">Improvement over time</h2>
        <p className="pf-panel-copy">Each point is a completed test&apos;s saved accuracy.</p>
        {improvement.length ? (
          <div className="mt-5 flex min-h-36 items-end gap-2 overflow-x-auto border-b border-l border-bg-border px-2 pb-2">
            {improvement.map((point, index) => (
              <div key={`${point.date}-${index}`} className="flex min-w-8 flex-1 flex-col items-center justify-end gap-2">
                <span className="text-[11px] tabular-nums text-text-muted">{point.accuracy}%</span>
                <div
                  className="w-full max-w-10 rounded-t bg-primary/80"
                  style={{ height: `${Math.max(4, point.accuracy * 1.1)}px` }}
                  title={`${new Date(point.date).toLocaleDateString()}: ${point.accuracy}%`}
                />
                <time className="text-[10px] text-text-muted">{new Date(point.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time>
              </div>
            ))}
          </div>
        ) : <div className="mt-4"><Empty>Complete a practice test to start your trend.</Empty></div>}
      </section>

      <section className="pf-panel" aria-labelledby="aptitude-recent-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="aptitude-recent-heading" className="pf-panel-title">Recent tests</h2>
            <p className="pf-panel-copy">Your latest saved practice attempts.</p>
          </div>
        </div>
        {recentAttempts.length ? (
          <div className="divide-y divide-bg-border border-y border-bg-border">
            {recentAttempts.map((attempt) => (
              <Link
                key={attempt.id}
                to={`/app/aptitude/attempts/${attempt.id}`}
                className="flex flex-wrap items-center justify-between gap-3 py-4 transition-colors hover:bg-bg-hover/40"
              >
                <span>
                  <span className="block font-medium text-text">{attempt.topic}</span>
                  <span className="mt-1 block text-xs text-text-muted">
                    {attempt.category} - {attempt.difficulty.toLowerCase()} - {attempt.totalQuestions} questions
                  </span>
                </span>
                <span className="text-right">
                  <span className="block font-semibold tabular-nums text-text">{attempt.accuracy}%</span>
                  <time className="mt-1 block text-xs text-text-muted">
                    {attempt.submittedAt ? new Date(attempt.submittedAt).toLocaleDateString() : "Completed"}
                  </time>
                </span>
              </Link>
            ))}
          </div>
        ) : <Empty>Your completed aptitude tests will appear here.</Empty>}
      </section>
    </section>
  );
}
