import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, MessageSquareText, Volume2 } from "lucide-react";
import AIInterviewer from "./AIInterviewer";
import ConversationTranscript from "./ConversationTranscript";
import EndInterviewModal from "./EndInterviewModal";
import InterviewTimer from "./InterviewTimer";
import VoiceControls from "./VoiceControls";
import Button from "../ui/Button";
import Card from "../ui/Card";
import aiInterviewService from "../../services/aiInterviewService";
import interviewEvaluationService from "../../services/interviewEvaluationService";
import interviewService from "../../services/interviewService";
import voiceService from "../../services/voiceService";

function errorText(error, fallback) {
  return error?.response?.data?.message || fallback;
}

function displayLabel(session) {
  const type = session.customType || session.type?.replaceAll("-", " ");
  const topic = session.customTopic || session.topic?.replaceAll("-", " ");
  return [type, topic, session.difficulty].filter(Boolean).join(" · ");
}

export default function InterviewRoom({ session, onSessionUpdate, onExit }) {
  const [aiState, setAiState] = useState("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [textFallback, setTextFallback] = useState(session.mode === "text");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [evaluationFailure, setEvaluationFailure] = useState("");
  const [pendingAnswer, setPendingAnswer] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [showEndConfirmation, setShowEndConfirmation] = useState(false);
  const recordingRef = useRef(null);
  const audioRef = useRef(null);
  const pendingVoiceRef = useRef(null);
  const autoPlayedTurnRef = useRef(null);

  const latestAssistant = useMemo(
    () => [...(session.transcript || [])].reverse().find((turn) => turn.role === "assistant"),
    [session.transcript],
  );
  const isPaused = session.status === "paused";
  const isCompleted = session.status === "completed";
  const isVoiceMode = session.mode === "voice" && !textFallback;
  const isBusy = aiState === "thinking" || aiState === "processing" || aiState === "speaking" || isEvaluating;

  const playSpeech = useCallback(async (text) => {
    if (!text || session.mode !== "voice") return;
    setVoiceError("");
    setAiState("speaking");
    try {
      const { data } = await interviewService.generateSpeech(session.id, text);
      const source = URL.createObjectURL(data);
      const audio = new Audio(source);
      if (audioRef.current?.src.startsWith("blob:")) URL.revokeObjectURL(audioRef.current.src);
      audioRef.current?.pause();
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(source);
        if (audioRef.current === audio) audioRef.current = null;
        setAiState("idle");
      };
      audio.onerror = () => {
        URL.revokeObjectURL(source);
        if (audioRef.current === audio) audioRef.current = null;
        setAiState("idle");
        setVoiceError("The interviewer audio could not be played. Read the transcript or try again.");
      };
      await audio.play();
    } catch (playError) {
      setAiState("idle");
      setVoiceError(errorText(playError, "Voice playback is unavailable. Read the transcript or try again."));
    }
  }, [session.id, session.mode]);

  useEffect(() => {
    if (session.mode !== "voice" || !latestAssistant || autoPlayedTurnRef.current === latestAssistant.id) return;
    autoPlayedTurnRef.current = latestAssistant.id;
    playSpeech(latestAssistant.text);
  }, [session.id, session.mode, latestAssistant, playSpeech]);

  useEffect(() => () => {
    recordingRef.current?.dispose();
    audioRef.current?.pause();
    if (audioRef.current?.src.startsWith("blob:")) URL.revokeObjectURL(audioRef.current.src);
  }, []);

  const updateSession = (updated) => {
    onSessionUpdate(updated);
    if (updated.error) setError(updated.error);
    else setError("");
  };

  const completeInterview = async () => {
    if (isCompleted || isEvaluating) return;
    setIsEvaluating(true);
    setError("");
    setEvaluationFailure("");
    setAiState("processing");
    try {
      const { data } = await interviewEvaluationService.evaluateInterview(session.id);
      updateSession(data);
    } catch (completeError) {
      setEvaluationFailure(errorText(
        completeError,
        "Interview feedback could not be created. Your transcript is saved; retry the evaluation.",
      ));
    } finally {
      setAiState("idle");
      setIsEvaluating(false);
      setShowEndConfirmation(false);
    }
  };

  const submitText = async (text, requestId = crypto.randomUUID()) => {
    const cleanText = text.trim();
    if (!cleanText || isBusy || isPaused) return;
    setError("");
    setAiState("thinking");
    try {
      const { data } = await aiInterviewService.submitAnswer(session.id, cleanText, requestId);
      updateSession(data);
      setAnswer("");
      if (data.error) setPendingAnswer({ text: cleanText, requestId });
      else setPendingAnswer(null);
    } catch (submitError) {
      setPendingAnswer({ text: cleanText, requestId });
      setError(errorText(submitError, "Your answer could not be confirmed. Retry it using the same request."));
    } finally {
      setAiState("idle");
    }
  };

  const transcribeRecording = async (audio) => {
    pendingVoiceRef.current = audio;
    setVoiceError("");
    setError("");
    setAiState("transcribing");
    try {
      const { data } = await aiInterviewService.transcribeAudio(session.id, audio);
      const transcript = data?.transcript?.trim();
      if (!transcript) {
        throw new Error("No speech was recognized. Record your answer again or switch to text.");
      }
      pendingVoiceRef.current = null;
      setAnswer(transcript);
    } catch (submitError) {
      setVoiceError(errorText(submitError, "The recording could not be transcribed. Retry it or switch to text."));
    } finally {
      setAiState("idle");
    }
  };

  const startRecording = async () => {
    if (pendingVoiceRef.current) {
      setVoiceError("Retry or switch to text before recording another answer.");
      return;
    }
    setVoiceError("");
    setError("");
    try {
      recordingRef.current = await voiceService.startRecording(
        (audio) => {
          recordingRef.current = null;
          transcribeRecording(audio);
        },
        (recordError) => {
          recordingRef.current = null;
          setAiState("idle");
          setVoiceError(recordError.message);
        },
      );
      setIsMuted(false);
      setAiState("listening");
    } catch (recordError) {
      setTextFallback(true);
      setVoiceError(recordError.message || "Microphone access is unavailable. You can answer by text.");
    }
  };

  const stopRecording = () => {
    if (!recordingRef.current) return;
    const recording = recordingRef.current;
    recordingRef.current = null;
    setAiState("transcribing");
    try {
      recording.stop();
    } catch (stopError) {
      setAiState("idle");
      setVoiceError(stopError.message || "The recording could not be stopped. Try again or switch to text.");
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    recordingRef.current?.setMuted(nextMuted);
    setIsMuted(nextMuted);
  };

  const pauseInterview = async () => {
    if (recordingRef.current) return;
    setError("");
    try {
      const { data } = await interviewService.pause(session.id);
      updateSession(data);
    } catch (pauseError) {
      setError(errorText(pauseError, "The interview could not be paused."));
    }
  };

  const resumeInterview = async () => {
    setError("");
    try {
      const { data } = await interviewService.resume(session.id);
      updateSession(data);
    } catch (resumeError) {
      setError(errorText(resumeError, "The interview could not be resumed."));
    }
  };

  const leaveInterview = async () => {
    if (session.status === "active") {
      setIsLeaving(true);
      setError("");
      try {
        const { data } = await interviewService.pause(session.id);
        updateSession(data);
      } catch (leaveError) {
        setError(errorText(leaveError, "The interview could not be paused. Stay here and retry."));
        setIsLeaving(false);
        return;
      }
    }
    onExit();
  };

  const retryInterviewer = () => {
    if (pendingAnswer) submitText(pendingAnswer.text, pendingAnswer.requestId);
    else if (pendingVoiceRef.current) transcribeRecording(pendingVoiceRef.current);
  };

  const modeLabel = session.mode === "voice" ? "Voice" : "Text";

  if (isCompleted) {
    return (
      <div className="pf-page">
        <Card hover={false} className="mx-auto max-w-2xl p-6">
          <h1 className="pf-panel-title">Interview feedback is ready</h1>
          <p className="pf-panel-copy">Open the saved results to review your transcript and evaluation.</p>
          <Button className="mt-5" onClick={onExit} icon={ArrowLeft}>Return to interview practice</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-bg">
      <header className="border-b border-bg-border bg-bg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="min-w-0">
            <p className="pf-eyebrow">AI mock interview / {modeLabel}</p>
            <p className="truncate text-sm font-medium capitalize text-text">{displayLabel(session)}</p>
          </div>
          <div className="flex items-center gap-3">
            <InterviewTimer
              durationMinutes={session.durationMinutes}
              elapsedSeconds={session.elapsedSeconds}
              isPaused={isPaused}
              onExpire={completeInterview}
            />
            <Button variant="secondary" onClick={leaveInterview} disabled={isBusy || aiState === "listening" || isLeaving}>
              Save and return
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-8 sm:py-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <Card hover={false} className="flex min-h-[65vh] flex-col p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="pf-eyebrow">{isPaused ? "Interview paused" : "Interview in progress"}</p>
              <h1 className="pf-panel-title">Your interviewer</h1>
            </div>
            {isPaused && <span className="rounded border border-warning/40 px-2.5 py-1 text-xs text-warning">Paused</span>}
          </div>

          <div className="flex flex-1 flex-col items-center justify-center py-6">
            <AIInterviewer state={aiState} message={latestAssistant?.text || ""} />
            {session.mode === "voice" && (
              <Button
                variant="secondary"
                className="mt-4"
                onClick={() => playSpeech(latestAssistant?.text)}
                disabled={!latestAssistant || isBusy || isPaused}
                icon={Volume2}
              >
                Play interviewer response
              </Button>
            )}
          </div>

          {isVoiceMode ? (
            <VoiceControls
              state={aiState}
              isMuted={isMuted}
              isPaused={isPaused}
              onStartListening={startRecording}
              onStopListening={stopRecording}
              onToggleMute={toggleMute}
              onRepeatQuestion={() => playSpeech(latestAssistant?.text)}
              onPause={pauseInterview}
              onResume={resumeInterview}
              onEnd={() => setShowEndConfirmation(true)}
              canRepeat={Boolean(latestAssistant)}
              disabled={isEvaluating}
            />
          ) : (
            <div className="border-t border-bg-border pt-5">
              <form onSubmit={(event) => { event.preventDefault(); submitText(answer); }}>
                <label htmlFor="interview-answer" className="block text-sm font-medium text-text">Your answer</label>
                <textarea
                  id="interview-answer"
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  rows={5}
                  maxLength={12000}
                  disabled={isPaused || isBusy}
                  placeholder="Type your response. Your answer is saved with this session."
                  className="pf-control mt-2 min-h-32 w-full resize-y px-3 py-3 text-sm leading-6"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-2">
                    {session.status === "active" ? (
                      <Button type="button" variant="secondary" onClick={pauseInterview} disabled={isBusy}>Pause</Button>
                    ) : (
                      <Button type="button" variant="secondary" onClick={resumeInterview}>Resume</Button>
                    )}
                    <Button type="button" variant="danger" onClick={() => setShowEndConfirmation(true)} disabled={isBusy}>End interview</Button>
                  </div>
                  <Button type="submit" disabled={!answer.trim() || isPaused || isBusy} loading={aiState === "thinking"} icon={MessageSquareText}>
                    Send answer
                  </Button>
                </div>
              </form>
              {session.mode === "voice" && (
                <button
                  type="button"
                  onClick={() => setTextFallback(false)}
                  disabled={isBusy || isPaused}
                  className="mt-3 min-h-10 text-sm text-primary-light underline underline-offset-4 disabled:opacity-50"
                >
                  Return to voice controls
                </button>
              )}
            </div>
          )}

          {isVoiceMode && (
            <div className="border-t border-bg-border pt-4">
              <p className="mb-3 text-xs leading-5 text-text-muted" aria-live="polite">
                {aiState === "listening" && "Recording your answer. Select Finish answer when you are done."}
                {aiState === "transcribing" && "Preparing and transcribing your recording. Your answer will not be submitted yet."}
              </p>
              {answer.trim() && (
                <form onSubmit={(event) => { event.preventDefault(); submitText(answer); }}>
                  <label htmlFor="voice-transcript" className="block text-sm font-medium text-text">
                    Review and edit your transcript
                  </label>
                  <p className="mt-1 text-xs leading-5 text-text-muted">
                    Check the recognized words before submitting your answer.
                  </p>
                  <textarea
                    id="voice-transcript"
                    value={answer}
                    onChange={(event) => { setAnswer(event.target.value); setVoiceError(""); }}
                    rows={4}
                    maxLength={12000}
                    disabled={isPaused || isBusy}
                    className="pf-control mt-2 min-h-28 w-full resize-y px-3 py-3 text-sm leading-6"
                  />
                  <Button
                    type="submit"
                    className="mt-3"
                    disabled={!answer.trim() || isPaused || isBusy}
                    loading={aiState === "thinking"}
                    icon={MessageSquareText}
                  >
                    Submit answer
                  </Button>
                </form>
              )}
              <button
                type="button"
                onClick={() => setTextFallback(true)}
                disabled={isBusy || isPaused}
                className="mt-3 min-h-10 text-sm text-primary-light underline underline-offset-4 disabled:opacity-50"
              >
                Switch to text answers
              </button>
            </div>
          )}

          {(error || voiceError || evaluationFailure) && (
            <div className="mt-4 space-y-3 rounded border border-danger/30 bg-danger/5 p-4" role="alert">
              <p className="text-sm leading-6 text-text">
                {evaluationFailure
                  ? `Interview evaluation failed. Your saved transcript is safe. ${evaluationFailure}`
                  : error || voiceError}
              </p>
              {evaluationFailure ? (
                <Button variant="secondary" onClick={completeInterview} disabled={isBusy}>
                  Retry evaluation
                </Button>
              ) : (pendingAnswer || pendingVoiceRef.current) ? (
                <Button variant="secondary" onClick={retryInterviewer} disabled={isBusy}>
                  {pendingVoiceRef.current ? "Retry transcription" : "Retry saved answer"}
                </Button>
              ) : null}
              {session.mode === "voice" && (
                <Button variant="secondary" onClick={() => setTextFallback(true)}>
                  Switch to text answers
                </Button>
              )}
            </div>
          )}
        </Card>

        <Card hover={false} className="flex min-h-[65vh] flex-col overflow-hidden">
          <div className="border-b border-bg-border p-5 sm:p-6">
            <p className="pf-eyebrow">Saved conversation</p>
            <h2 className="pf-panel-title">Interview transcript</h2>
            <p className="mt-1 text-sm leading-6 text-text-muted">
              Answers and interviewer messages are saved as the session continues.
            </p>
          </div>
          <ConversationTranscript conversation={session.transcript || []} />
        </Card>
      </main>

      {isEvaluating && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-bg/90 px-5" role="status" aria-live="polite">
          <Card hover={false} className="max-w-md p-6 text-center">
            <p className="pf-panel-title">Preparing interview feedback</p>
            <p className="pf-panel-copy">Your saved answers are being reviewed.</p>
          </Card>
        </div>
      )}
      <EndInterviewModal
        open={showEndConfirmation}
        onClose={() => setShowEndConfirmation(false)}
        onConfirm={completeInterview}
        remainingQuestions={0}
      />
      {error && !isCompleted && !session.transcript?.some((turn) => turn.role === "user") && (
        <p className="sr-only" role="status">{error}</p>
      )}
    </div>
  );
}
