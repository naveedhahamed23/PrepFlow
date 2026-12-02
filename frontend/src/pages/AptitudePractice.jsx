import { useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Clock3, Play, RotateCcw, Target } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import aptitudeService from "../services/aptitudeService";

function LoadError({ onRetry }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
      <span>Practice details could not be loaded.</span>
      <button type="button" className="pf-control" onClick={onRetry}>Retry</button>
    </div>
  );
}

function questionCountOptions(available) {
  const standard = [5, 10, 15, 20, 30].filter((count) => count <= available);
  return standard.length ? standard : Array.from({ length: available }, (_, index) => index + 1);
}

export default function AptitudePractice() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const { data: overview, loading, error, refetch } = useFetch(
    (signal) => aptitudeService.getPracticeOverview(topicId, signal),
    [topicId],
  );
  const difficultyOptions = useMemo(() => {
    if (!overview) return [];
    const options = Object.entries(overview.difficultyCounts || {})
      .filter(([, count]) => count > 0)
      .map(([difficulty]) => difficulty);
    if (overview.availableQuestions > 0) options.push("MIXED");
    return options;
  }, [overview]);
  const [difficulty, setDifficulty] = useState("");
  const [questionCount, setQuestionCount] = useState(null);
  const [durationMinutes, setDurationMinutes] = useState(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");

  const selectedDifficulty = difficultyOptions.includes(difficulty) ? difficulty : difficultyOptions[0];
  const availableForDifficulty = selectedDifficulty === "MIXED"
    ? overview?.availableQuestions || 0
    : overview?.difficultyCounts?.[selectedDifficulty] || 0;
  const countOptions = questionCountOptions(availableForDifficulty);
  const durationOptions = overview?.supportedDurations || [];
  const selectedCount = countOptions.includes(questionCount) ? questionCount : countOptions[0];
  const selectedDuration = durationOptions.includes(durationMinutes) ? durationMinutes : durationOptions[0];

  async function startPractice() {
    if (!selectedDifficulty || !selectedCount || !selectedDuration) return;
    setStarting(true);
    setStartError("");
    try {
      const { data } = await aptitudeService.startAttempt(topicId, {
        difficulty: selectedDifficulty,
        questionCount: selectedCount,
        durationMinutes: selectedDuration,
      });
      navigate(`/app/aptitude/attempts/${data.id}`);
    } catch (requestError) {
      setStartError(requestError.response?.data?.message || "A practice session could not be started.");
    } finally {
      setStarting(false);
    }
  }

  if (loading) {
    return (
      <div className="pf-page" aria-busy="true">
        <div className="h-8 w-64 animate-pulse rounded bg-bg-hover" />
        <div className="pf-panel mt-6 h-64 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="pf-page">
      <Link to="/app/aptitude" className="inline-flex min-h-10 items-center gap-2 text-sm text-text-muted hover:text-text">
        <ArrowLeft size={16} aria-hidden="true" />
        Aptitude practice
      </Link>

      {error ? (
        <div className="mt-5"><LoadError onRetry={refetch} /></div>
      ) : !overview ? (
        <div className="pf-empty mt-5"><BookOpen size={20} aria-hidden="true" /><p>This topic is unavailable.</p></div>
      ) : (
        <>
          <header className="pf-page-header mt-3">
            <div>
              <p className="pf-eyebrow">{overview.topic.categoryName}</p>
              <h1 className="pf-page-title">{overview.topic.name}</h1>
              <p className="pf-page-lead">{overview.topic.description}</p>
            </div>
            {overview.activeAttemptId && (
              <Link to={`/app/aptitude/attempts/${overview.activeAttemptId}`} className="pf-control pf-control--primary">
                <RotateCcw size={16} aria-hidden="true" />
                Resume practice
              </Link>
            )}
          </header>

          <section aria-label="Topic question bank" className="grid gap-3 sm:grid-cols-3">
            <article className="pf-panel">
              <p className="pf-data-label">Available questions</p>
              <p className="pf-data-value">{overview.availableQuestions}</p>
            </article>
            <article className="pf-panel">
              <p className="pf-data-label">Your attempts</p>
              <p className="pf-data-value">{overview.testsCompleted}</p>
              <p className="mt-1 text-xs text-text-muted">
                {overview.questionsAttempted} questions answered
              </p>
            </article>
            <article className="pf-panel">
              <p className="pf-data-label">Accuracy</p>
              <p className="pf-data-value">{Number.isFinite(overview.accuracy) ? `${overview.accuracy}%` : "N/A"}</p>
              <p className="mt-1 text-xs text-text-muted">
                {overview.lastPracticed ? `Last practiced ${new Date(overview.lastPracticed).toLocaleDateString()}` : "No completed tests yet"}
              </p>
            </article>
          </section>

          <section className="pf-panel max-w-3xl" aria-labelledby="aptitude-topic-trend-heading">
            <h2 id="aptitude-topic-trend-heading" className="pf-panel-title">Recent performance</h2>
            <p className="pf-panel-copy">Accuracy from your completed tests in this topic.</p>
            {overview.trend.length ? (
              <div className="mt-5 flex min-h-32 items-end gap-3 overflow-x-auto border-b border-l border-bg-border px-3 pb-2">
                {overview.trend.slice(-8).map((point, index) => (
                  <div key={`${point.date}-${index}`} className="flex min-w-9 flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-[11px] tabular-nums text-text-muted">{point.accuracy}%</span>
                    <div className="w-full max-w-10 rounded-t bg-primary/80" style={{ height: `${Math.max(4, point.accuracy * 1.1)}px` }} />
                    <time className="text-[10px] text-text-muted">
                      {new Date(point.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </time>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-md border border-dashed border-bg-border px-4 py-6 text-sm text-text-muted">
                Finish a practice test to see your topic trend.
              </p>
            )}
          </section>

          <section className="pf-panel max-w-3xl" aria-labelledby="aptitude-config-heading">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary-light">
                <Target size={19} aria-hidden="true" />
              </span>
              <div>
                <h2 id="aptitude-config-heading" className="pf-panel-title">Configure practice</h2>
                <p className="pf-panel-copy">Question counts and difficulty reflect this topic&apos;s available bank.</p>
              </div>
            </div>

            {overview.availableQuestions === 0 ? (
              <div className="pf-empty mt-5">
                <BookOpen size={20} aria-hidden="true" />
                <p>There are no questions available for this topic yet.</p>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <label className="block text-sm font-medium text-text">
                  Difficulty
                  <select
                    className="mt-2 min-h-11 w-full rounded-md border border-bg-border bg-bg px-3 text-sm text-text focus:border-primary focus:outline-none"
                    value={selectedDifficulty}
                    onChange={(event) => setDifficulty(event.target.value)}
                  >
                    {difficultyOptions.map((option) => (
                      <option key={option} value={option}>
                        {option === "MIXED" ? "Mixed" : `${option[0]}${option.slice(1).toLowerCase()}`}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-medium text-text">
                  Questions
                  <select
                    className="mt-2 min-h-11 w-full rounded-md border border-bg-border bg-bg px-3 text-sm text-text focus:border-primary focus:outline-none"
                    value={selectedCount}
                    onChange={(event) => setQuestionCount(Number(event.target.value))}
                  >
                    {countOptions.map((count) => <option key={count} value={count}>{count} questions</option>)}
                  </select>
                </label>
                <label className="block text-sm font-medium text-text">
                  Duration
                  <select
                    className="mt-2 min-h-11 w-full rounded-md border border-bg-border bg-bg px-3 text-sm text-text focus:border-primary focus:outline-none"
                    value={selectedDuration}
                    onChange={(event) => setDurationMinutes(Number(event.target.value))}
                  >
                    {durationOptions.map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
                  </select>
                </label>
              </div>
            )}

            {startError && <p role="alert" className="mt-4 text-sm text-danger">{startError}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="pf-control pf-control--primary"
                onClick={startPractice}
                disabled={starting || overview.availableQuestions === 0}
              >
                <Play size={16} aria-hidden="true" />
                {starting ? "Preparing test..." : "Start practice"}
              </button>
              <span className="inline-flex items-center gap-2 text-sm text-text-muted">
                <Clock3 size={15} aria-hidden="true" />
                Answers are saved as you go
              </span>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
