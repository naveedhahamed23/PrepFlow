import { useCallback, useEffect, useRef, useState } from "react";
import { Target, Play, Pause, RotateCcw, CheckCircle2, XCircle } from "lucide-react";
import Modal from "../ui/Modal";
import { cn } from "../../utils/cn";

const STORAGE_KEY = "prepflow.study-planner.focus-session.v1";
const DURATIONS = [25, 50];
const SESSION_STATUSES = ["running", "paused", "completed", "interrupted"];

const createSessionId = () => (
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
);

const readStoredSession = () => {
  try {
    if (typeof window === "undefined") return { session: null, error: "" };
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return { session: null, error: "" };

    const session = JSON.parse(stored);
    if (
      !session
      || typeof session.id !== "string"
      || !DURATIONS.includes(session.duration)
      || !SESSION_STATUSES.includes(session.status)
      || !Number.isFinite(session.remainingSeconds)
      || (session.status === "running" && !Number.isFinite(session.endsAt))
    ) {
      window.localStorage.removeItem(STORAGE_KEY);
      return { session: null, error: "An invalid saved timer was cleared. Start a new focus session when you’re ready." };
    }

    const remainingSeconds = session.status === "running"
      ? Math.max(0, Math.ceil((session.endsAt - Date.now()) / 1000))
      : Math.max(0, Math.min(session.duration * 60, session.remainingSeconds));
    const status = session.status === "running" && remainingSeconds === 0
      ? "completed"
      : session.status;

    return {
      session: {
        ...session,
        remainingSeconds,
        status,
        endsAt: status === "running" ? session.endsAt : null,
        completionNotified: Boolean(session.completionNotified),
      },
      error: "",
    };
  } catch {
    return {
      session: null,
      error: "The saved focus timer could not be restored. You can start a new session.",
    };
  }
};

const formatTime = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
};

const formatDuration = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (minutes === 0) return `${remainder} sec`;
  if (remainder === 0) return `${minutes} min`;
  return `${minutes} min ${remainder} sec`;
};

export default function FocusModeCard({ onFocusSessionComplete }) {
  const [restored] = useState(readStoredSession);
  const [session, setSession] = useState(restored.session);
  const [selectedDuration, setSelectedDuration] = useState(restored.session?.duration || 25);
  const [timerModalOpen, setTimerModalOpen] = useState(Boolean(restored.session));
  const [storageError, setStorageError] = useState(restored.error);
  const [completionError, setCompletionError] = useState("");
  const completionNotifications = useRef(new Set());

  const persistSession = useCallback((nextSession) => {
    try {
      if (nextSession) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
      else window.localStorage.removeItem(STORAGE_KEY);
      setStorageError("");
    } catch {
      setStorageError("Timer progress could not be saved in this browser.");
    }
  }, []);

  useEffect(() => {
    persistSession(session);
  }, [session, persistSession]);

  const notifyCompletion = useCallback((completedSession) => {
    if (completedSession.completionNotified || completionNotifications.current.has(completedSession.id)) {
      setSession({ ...completedSession, completionNotified: true });
      return;
    }

    completionNotifications.current.add(completedSession.id);
    const notifiedSession = { ...completedSession, completionNotified: true };
    persistSession(notifiedSession);
    setSession(notifiedSession);
    if (!onFocusSessionComplete) return;

    try {
      const result = onFocusSessionComplete(notifiedSession.duration);
      if (result && typeof result.then === "function") {
        result.catch(() => setCompletionError("Your focus timer finished, but the session could not be recorded."));
      }
    } catch {
      setCompletionError("Your focus timer finished, but the session could not be recorded.");
    }
  }, [onFocusSessionComplete, persistSession]);

  useEffect(() => {
    if (session?.status === "completed" && !session.completionNotified) {
      notifyCompletion(session);
    }
  }, [session, notifyCompletion]);

  const completeSession = useCallback((currentSession) => {
    notifyCompletion({
      ...currentSession,
      status: "completed",
      remainingSeconds: 0,
      endsAt: null,
    });
  }, [notifyCompletion]);

  useEffect(() => {
    if (session?.status !== "running") return undefined;
    const sessionId = session.id;
    const interval = window.setInterval(() => {
      const remainingSeconds = Math.max(0, Math.ceil((session.endsAt - Date.now()) / 1000));
      if (remainingSeconds === 0) {
        completeSession(session);
        return;
      }
      setSession((current) => (
        current?.id === sessionId && current.status === "running"
          ? { ...current, remainingSeconds }
          : current
      ));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [session, completeSession]);

  const handleStartSession = () => {
    if (session?.status === "paused") {
      const resumed = {
        ...session,
        status: "running",
        endsAt: Date.now() + (session.remainingSeconds * 1000),
      };
      setSession(resumed);
      setTimerModalOpen(true);
      setCompletionError("");
      return;
    }

    setSession({
      id: createSessionId(),
      duration: selectedDuration,
      remainingSeconds: selectedDuration * 60,
      status: "running",
      endsAt: Date.now() + (selectedDuration * 60 * 1000),
      completionNotified: false,
    });
    setTimerModalOpen(true);
    setCompletionError("");
  };

  const handlePause = () => {
    if (session?.status !== "running") return;
    const remainingSeconds = Math.max(0, Math.ceil((session.endsAt - Date.now()) / 1000));
    if (remainingSeconds === 0) {
      completeSession(session);
      return;
    }
    setSession({ ...session, status: "paused", remainingSeconds, endsAt: null });
  };

  const handleReset = () => {
    if (!session) return;
    setSession({
      ...session,
      status: "paused",
      remainingSeconds: session.duration * 60,
      endsAt: null,
      completionNotified: false,
    });
    setCompletionError("");
  };

  const handleEndSession = () => {
    if (!session || !["running", "paused"].includes(session.status)) return;
    const remainingSeconds = session.status === "running"
      ? Math.max(0, Math.ceil((session.endsAt - Date.now()) / 1000))
      : session.remainingSeconds;
    if (remainingSeconds === 0) {
      completeSession(session);
      return;
    }
    setSession({ ...session, status: "interrupted", remainingSeconds, endsAt: null });
    setCompletionError("");
  };

  const handleCloseModal = () => {
    if (session?.status === "completed" || session?.status === "interrupted") return;
    if (session?.status === "running") handlePause();
    setTimerModalOpen(false);
  };

  const handleFinish = () => {
    setTimerModalOpen(false);
    setSession(null);
    setCompletionError("");
  };

  const totalSeconds = (session?.duration || selectedDuration) * 60;
  const remainingSeconds = session?.remainingSeconds ?? totalSeconds;
  const progress = totalSeconds
    ? Math.max(0, Math.min(100, ((totalSeconds - remainingSeconds) / totalSeconds) * 100))
    : 0;
  const elapsedSeconds = Math.max(0, totalSeconds - remainingSeconds);
  const isActive = session && ["running", "paused"].includes(session.status);
  const statusLabel = session?.status === "completed"
    ? "Session complete"
    : session?.status === "interrupted"
      ? "Session ended early"
      : session?.status === "running"
        ? "Focusing now"
        : "Paused";

  return (
    <>
      <section className="rounded-xl border border-[#1E2D45] bg-[#0D1424] p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary-light">
            <Target size={19} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white">Focus Mode</h2>
            <p className="mt-1 text-xs leading-5 text-text-muted">
              Set aside distractions and give one task your full attention.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStartSession}
            className="flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
          >
            <Play size={14} fill="currentColor" />
            <span>{session?.status === "paused" ? "Resume focus session" : "Start focus session"}</span>
          </button>

          {DURATIONS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              onClick={() => setSelectedDuration(minutes)}
              disabled={Boolean(isActive)}
              aria-pressed={selectedDuration === minutes}
              className={cn(
                "min-h-10 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 disabled:cursor-not-allowed disabled:opacity-50",
                selectedDuration === minutes
                  ? "border-blue-400/50 bg-blue-500/10 text-blue-200"
                  : "border-[#263650] bg-[#080F1D] text-text-muted hover:text-white"
              )}
            >
              {minutes} min
            </button>
          ))}
        </div>
        {storageError && <p role="status" className="mt-3 text-xs text-amber-200">{storageError}</p>}
      </section>

      <Modal open={timerModalOpen} onClose={handleCloseModal} title="Focus session" size="sm">
        <div className="flex flex-col items-center py-3 text-center">
          <div className="relative flex h-48 w-48 items-center justify-center" aria-label="Focus session progress">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
              <path
                strokeWidth="2.5"
                stroke="#1E2D45"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-primary transition-[stroke-dasharray] duration-300 ease-linear"
                strokeDasharray={`${progress}, 100`}
                strokeWidth="2.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              {session?.status === "completed" || session?.status === "interrupted" ? (
                <>
                  <span className="text-3xl font-bold tabular-nums text-white">{formatDuration(elapsedSeconds)}</span>
                  <span className="mt-1 text-xs font-semibold text-primary-light">focused</span>
                </>
              ) : (
                <>
                  <span role="timer" aria-label={`${Math.floor(remainingSeconds / 60)} minutes ${remainingSeconds % 60} seconds remaining`} className="font-mono text-4xl font-black tracking-tight tabular-nums text-white">
                    {formatTime(remainingSeconds)}
                  </span>
                  <span className="mt-1 text-xs font-semibold text-primary-light">{statusLabel}</span>
                </>
              )}
            </div>
          </div>

          {session?.status === "completed" && (
            <p className="mt-2 text-sm text-slate-300">
              You completed your {session.duration}-minute focus session.
            </p>
          )}
          {session?.status === "interrupted" && (
            <div className="mt-2">
              <p className="text-sm font-semibold text-amber-200">Session ended early</p>
              <p className="mt-1 text-sm text-slate-300">
                You focused for {formatDuration(elapsedSeconds)} of {session.duration} minutes.
              </p>
            </div>
          )}
          {session?.status === "paused" && (
            <p className="mt-2 text-sm text-slate-300">Your progress is saved. Resume whenever you’re ready.</p>
          )}

          {storageError && <p role="status" className="mt-3 text-xs text-amber-200">{storageError}</p>}
          {completionError && <p role="alert" className="mt-3 text-xs text-rose-200">{completionError}</p>}

          <div className="mt-6 flex w-full flex-wrap items-center justify-center gap-2">
            {session?.status === "completed" || session?.status === "interrupted" ? (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
              >
                {session.status === "completed" ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                Finish session
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={session?.status === "running" ? handlePause : handleStartSession}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
                >
                  {session?.status === "running" ? <Pause size={16} /> : <Play size={16} />}
                  {session?.status === "running" ? "Pause" : "Resume"}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#263650] px-4 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
                  aria-label="Reset timer"
                  title="Reset timer"
                >
                  <RotateCcw size={15} />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleEndSession}
                  className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-rose-300 transition-colors hover:bg-rose-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
                >
                  End session
                </button>
              </>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
