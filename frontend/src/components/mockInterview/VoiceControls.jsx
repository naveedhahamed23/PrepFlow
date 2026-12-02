import { Mic, MicOff, Pause, Play, RotateCcw, Square } from "lucide-react";
import Button from "../ui/Button";

export default function VoiceControls({
  state,
  isMuted,
  isPaused,
  onStartListening,
  onStopListening,
  onToggleMute,
  onRepeatQuestion,
  onPause,
  onResume,
  onEnd,
  canRepeat,
  disabled,
}) {
  const isRecording = state === "listening";
  const isTranscribing = state === "transcribing";
  const isBusy = state === "thinking" || state === "processing" || isTranscribing || state === "speaking";

  return (
    <div className="border-t border-bg-border pt-5">
      {(isRecording || isTranscribing) && (
        <p className="mb-4 text-center text-sm font-medium text-text" role="status" aria-live="polite">
          {isRecording ? "Recording your answer…" : "Transcribing your recording…"}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-3">
      <Button
        variant="secondary"
        onClick={onRepeatQuestion}
        disabled={!canRepeat || isRecording || isBusy || disabled}
        icon={RotateCcw}
      >
        Repeat question
      </Button>
      {isRecording ? (
        <>
          <Button variant="secondary" onClick={onToggleMute} icon={isMuted ? MicOff : Mic}>
            {isMuted ? "Unmute" : "Mute"}
          </Button>
          <Button onClick={onStopListening} icon={Square}>Finish answer</Button>
        </>
      ) : (
        <Button onClick={onStartListening} disabled={isBusy || isPaused || disabled} icon={Mic}>
          Start recording
        </Button>
      )}
      {isPaused ? (
        <Button variant="secondary" onClick={onResume} icon={Play}>Resume</Button>
      ) : (
        <Button variant="secondary" onClick={onPause} disabled={isRecording || disabled} icon={Pause}>Pause</Button>
      )}
      <Button variant="danger" onClick={onEnd} disabled={isBusy || isRecording || disabled} icon={Square}>End interview</Button>
      </div>
    </div>
  );
}
