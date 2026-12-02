import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Check, Clock3, LoaderCircle } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import aptitudeService from "../services/aptitudeService";

const optionLetters = ["A", "B", "C", "D"];

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function ResultView({ result }) {
  const elapsedMinutes = Math.floor(result.elapsedSeconds / 60);
  const elapsedSeconds = result.elapsedSeconds % 60;
  return (
    <div className="pf-page">
      <header className="pf-page-header">
        <div>
          <p className="pf-eyebrow">{result.topic} - {result.difficulty.toLowerCase()}</p>
          <h1 className="pf-page-title">{result.status === "EXPIRED" ? "Time is up" : "Practice complete"}</h1>
          <p className="pf-page-lead">Review your answers and the reasoning behind each solution.</p>
        </div>
        <Link to="/app/aptitude" className="pf-control"><ArrowLeft size={16} aria-hidden="true" />Aptitude home</Link>
      </header>

      <section aria-label="Test results" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          ["Score", `${result.correctAnswers} / ${result.totalQuestions}`],
          ["Correct", result.correctAnswers],
          ["Incorrect", result.incorrectAnswers],
          ["Unanswered", result.unansweredQuestions],
          ["Accuracy", `${result.accuracy}%`],
        ].map(([label, value]) => (
          <article key={label} className="pf-panel">
            <p className="pf-data-label">{label}</p>
            <p className="pf-data-value">{value}</p>
          </article>
        ))}
      </section>
      <p className="text-sm text-text-muted">
        Time taken: {elapsedMinutes}m {String(elapsedSeconds).padStart(2, "0")}s
      </p>

      <section aria-labelledby="aptitude-review-heading">
        <div className="mb-4">
          <h2 id="aptitude-review-heading" className="pf-panel-title">Answer review</h2>
          <p className="pf-panel-copy">Correct answers and explanations are available after submission.</p>
        </div>
        <div className="space-y-4">
          {result.questions.map((question, index) => (
            <article key={question.id} className="pf-panel">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h3 className="font-medium leading-6 text-text">
                  <span className="mr-2 text-text-muted">{index + 1}.</span>{question.question}
                </h3>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  question.correct ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
                }`}>
                  {question.correct ? "Correct" : question.selectedOption ? "Incorrect" : "Unanswered"}
                </span>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {optionLetters.map((letter) => {
                  const isCorrect = question.correctOption === letter;
                  const isSelected = question.selectedOption === letter;
                  return (
                    <div
                      key={letter}
                      className={`flex items-start gap-3 rounded-md border p-3 text-sm ${
                        isCorrect
                          ? "border-success/40 bg-success/10 text-text"
                          : isSelected
                            ? "border-danger/40 bg-danger/10 text-text"
                            : "border-bg-border text-text-muted"
                      }`}
                    >
                      <span className="font-semibold">{letter}</span>
                      <span>{question.options[letter]}</span>
                      {isCorrect && <Check size={15} className="ml-auto shrink-0 text-success" aria-label="Correct answer" />}
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 border-t border-bg-border pt-3 text-sm leading-6 text-text-muted">
                <span className="font-medium text-text">Explanation:</span> {question.explanation}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function AptitudeAttempt() {
  const { attemptId } = useParams();
  const [attempt, setAttempt] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingQuestion, setSavingQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [activeIndex, setActiveIndex] = useState(0);
  const savePromiseRef = useRef(null);
  const submitInFlightRef = useRef(false);

  const loadAttempt = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await aptitudeService.getAttempt(attemptId, signal);
      setAttempt(data);
    } catch (requestError) {
      if (!signal?.aborted) setError(requestError.response?.data?.message || "This practice session could not be loaded.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => {
    const controller = new AbortController();
    loadAttempt(controller.signal);
    return () => controller.abort();
  }, [loadAttempt]);

  const remainingSeconds = useMemo(() => {
    if (!attempt?.expiresAt) return 0;
    return Math.max(0, Math.ceil((new Date(attempt.expiresAt).getTime() - now) / 1000));
  }, [attempt?.expiresAt, now]);

  useEffect(() => {
    if (attempt?.status !== "IN_PROGRESS") return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [attempt?.status]);

  useEffect(() => {
    if (!attempt || attempt.status === "IN_PROGRESS" || result) return undefined;
    const controller = new AbortController();
    aptitudeService.getAttemptResult(attemptId, controller.signal)
      .then(({ data }) => setResult(data))
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.response?.data?.message || "Test results could not be loaded.");
        }
      });
    return () => controller.abort();
  }, [attempt, attemptId, result]);

  const submit = useCallback(async (confirmSubmission) => {
    if (submitInFlightRef.current) return;
    if (confirmSubmission && !window.confirm("Submit this test and view your results?")) return;
    submitInFlightRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      if (savePromiseRef.current) await savePromiseRef.current;
      const { data } = await aptitudeService.submitAttempt(attemptId);
      setResult(data);
      setAttempt((current) => current ? { ...current, status: data.status } : current);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "The test could not be submitted. Your saved answers are still available.");
    } finally {
      submitInFlightRef.current = false;
      setSubmitting(false);
    }
  }, [attemptId]);

  useEffect(() => {
    if (attempt?.status === "IN_PROGRESS" && remainingSeconds === 0) submit(false);
  }, [attempt?.status, remainingSeconds, submit]);

  async function chooseAnswer(question, selectedOption) {
    if (!attempt || attempt.status !== "IN_PROGRESS" || savingQuestion) return;
    setSavingQuestion(question.id);
    setError("");
    setAttempt((current) => current ? {
      ...current,
      questions: current.questions.map((item) => (
        item.id === question.id ? { ...item, selectedOption } : item
      )),
    } : current);
    const pending = aptitudeService.saveAnswer(attemptId, question.id, selectedOption);
    savePromiseRef.current = pending;
    try {
      const { data } = await pending;
      setAttempt(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Your answer could not be saved. Please try again.");
      try {
        const { data } = await aptitudeService.getAttempt(attemptId);
        setAttempt(data);
      } catch {
        await loadAttempt();
      }
    } finally {
      savePromiseRef.current = null;
      setSavingQuestion("");
    }
  }

  if (loading) {
    return <div className="pf-page" aria-busy="true"><div className="pf-panel h-80 animate-pulse" /></div>;
  }
  if (result) return <ResultView result={result} />;
  if (error && !attempt) {
    return (
      <div className="pf-page">
        <div role="alert" className="pf-empty border-danger/30 text-danger">
          <AlertCircle size={20} aria-hidden="true" />
          <p>{error}</p>
          <button type="button" className="pf-control" onClick={() => loadAttempt()}>Retry</button>
        </div>
        <Link to="/app/aptitude" className="pf-control w-fit"><ArrowLeft size={16} aria-hidden="true" />Aptitude home</Link>
      </div>
    );
  }
  if (!attempt) return null;

  const activeQuestion = attempt.questions[activeIndex];
  const answeredCount = attempt.questions.filter((question) => question.selectedOption).length;
  const progress = Math.round((answeredCount / attempt.questionCount) * 100);

  return (
    <div className="pf-page">
      <header className="flex flex-col gap-4 border-b border-bg-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="pf-eyebrow">{attempt.topic} - {attempt.difficulty.toLowerCase()} practice</p>
          <h1 className="text-2xl font-semibold tracking-tight text-text">Question {activeIndex + 1} of {attempt.questionCount}</h1>
        </div>
        <div className={`inline-flex min-h-11 items-center gap-2 self-start rounded-md border px-3 font-semibold tabular-nums sm:self-auto ${
          remainingSeconds <= 60 ? "border-danger/40 bg-danger/10 text-danger" : "border-bg-border bg-bg-card text-text"
        }`} aria-live="polite" aria-label={`Time remaining ${formatTime(remainingSeconds)}`}>
          <Clock3 size={17} aria-hidden="true" />
          {formatTime(remainingSeconds)}
        </div>
      </header>

      <div>
        <div className="mb-2 flex justify-between text-xs text-text-muted">
          <span>{answeredCount} of {attempt.questionCount} answered</span>
          <span>{progress}%</span>
        </div>
        <div className="pf-progress-track h-2" role="progressbar" aria-label="Answered questions" aria-valuemin={0} aria-valuemax={attempt.questionCount} aria-valuenow={answeredCount}>
          <div className="pf-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {error && <div role="alert" className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error}</div>}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <section className="pf-panel" aria-labelledby="active-question">
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-sm font-semibold text-primary-light">
              {activeIndex + 1}
            </span>
            <h2 id="active-question" className="pt-1 text-lg font-medium leading-7 text-text">{activeQuestion.question}</h2>
          </div>
          <div className="mt-6 grid gap-3">
            {optionLetters.map((letter) => (
              <button
                type="button"
                key={letter}
                aria-pressed={activeQuestion.selectedOption === letter}
                disabled={Boolean(savingQuestion) || submitting || attempt.status !== "IN_PROGRESS"}
                onClick={() => chooseAnswer(activeQuestion, letter)}
                className={`flex min-h-12 items-center gap-3 rounded-md border p-3 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${
                  activeQuestion.selectedOption === letter
                    ? "border-primary/50 bg-primary/10 text-text"
                    : "border-bg-border bg-bg text-text-muted hover:border-primary/35 hover:bg-bg-hover hover:text-text"
                }`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-bg-border text-xs font-semibold">{letter}</span>
                <span>{activeQuestion.options[letter]}</span>
                {savingQuestion === activeQuestion.id && activeQuestion.selectedOption === letter
                  ? <LoaderCircle size={16} className="ml-auto animate-spin" aria-label="Saving answer" />
                  : null}
              </button>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-bg-border pt-4">
            <button type="button" className="pf-control" disabled={activeIndex === 0} onClick={() => setActiveIndex((index) => index - 1)}>
              <ArrowLeft size={15} aria-hidden="true" />Previous
            </button>
            {activeIndex < attempt.questionCount - 1 ? (
              <button type="button" className="pf-control pf-control--primary" onClick={() => setActiveIndex((index) => index + 1)}>
                Next<ArrowRight size={15} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className="pf-control pf-control--primary" disabled={submitting || Boolean(savingQuestion)} onClick={() => submit(true)}>
                {submitting ? "Submitting..." : "Submit test"}
              </button>
            )}
          </div>
        </section>

        <aside className="pf-panel h-fit" aria-label="Question navigation">
          <h2 className="pf-panel-title">Questions</h2>
          <p className="pf-panel-copy">Select a number to move through the test.</p>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {attempt.questions.map((question, index) => (
              <button
                key={question.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Question ${index + 1}${question.selectedOption ? ", answered" : ", unanswered"}`}
                aria-current={activeIndex === index ? "step" : undefined}
                className={`flex min-h-10 items-center justify-center rounded-md border text-sm font-medium tabular-nums ${
                  activeIndex === index
                    ? "border-primary bg-primary text-white"
                    : question.selectedOption
                      ? "border-success/40 bg-success/10 text-success"
                      : "border-bg-border bg-bg text-text-muted hover:bg-bg-hover"
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-text-muted">
            <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />Answered
            <span className="ml-2 h-2 w-2 rounded-full bg-bg-hover" aria-hidden="true" />Unanswered
          </div>
          <button type="button" className="pf-control mt-5 w-full" disabled={submitting || Boolean(savingQuestion)} onClick={() => submit(true)}>
            {submitting ? "Submitting..." : "Submit test"}
          </button>
        </aside>
      </div>
    </div>
  );
}
