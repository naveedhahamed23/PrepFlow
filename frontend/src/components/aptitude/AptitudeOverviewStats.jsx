import { Clock3, Hash, Target, Timer } from "lucide-react";

const metrics = [
  {
    key: "testsCompleted",
    label: "Tests completed",
    icon: Timer,
    unavailable: "No aptitude tests completed yet.",
    format: (value) => value.toLocaleString(),
  },
  {
    key: "averageAccuracy",
    label: "Average accuracy",
    icon: Target,
    unavailable: "No completed test results yet.",
    format: (value) => `${value}%`,
  },
  {
    key: "questionsAttempted",
    label: "Questions attempted",
    icon: Hash,
    unavailable: "No questions answered yet.",
    format: (value) => value.toLocaleString(),
  },
  {
    key: "studyMinutes",
    label: "Practice time",
    icon: Clock3,
    unavailable: "No practice time recorded yet.",
    format: (value) => {
      const hours = Math.floor(value / 60);
      const minutes = value % 60;
      return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
    },
  },
];

export default function AptitudeOverviewStats({ summary, loading, error, onRetry }) {
  if (loading) {
    return (
      <section aria-label="Loading aptitude overview" aria-busy="true" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.key} className="pf-panel h-28 animate-pulse">
            <div className="h-3 w-24 rounded bg-bg-hover" />
            <div className="mt-5 h-6 w-16 rounded bg-bg-hover" />
          </div>
        ))}
      </section>
    );
  }

  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
        <span>Your aptitude overview could not be loaded.</span>
        <button type="button" className="pf-control" onClick={onRetry}>Retry overview</button>
      </div>
    );
  }

  return (
    <section aria-label="Aptitude overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(({ key, label, icon: Icon, unavailable, format }) => {
        const value = summary?.[key];
        const available = Number.isFinite(value);
        const message = key === "averageAccuracy" && available && value === 0
          ? "Accuracy across your completed tests."
          : available
            ? "From your saved aptitude test records."
            : unavailable;

        return (
          <article key={key} className="pf-panel">
            <div className="flex items-center justify-between gap-3">
              <p className="pf-data-label">{label}</p>
              <Icon size={16} className="text-primary-light" aria-hidden="true" />
            </div>
            <p className="pf-data-value">{available ? format(value) : "—"}</p>
            <p className="mt-1 text-xs leading-5 text-text-muted">{message}</p>
          </article>
        );
      })}
    </section>
  );
}
