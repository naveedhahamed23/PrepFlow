import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { cn } from "../../utils/cn";

export default function InterviewTimer({ durationMinutes, elapsedSeconds = 0, isPaused = false, onExpire }) {
  const [elapsed, setElapsed] = useState(elapsedSeconds);
  const onExpireRef = useRef(onExpire);
  const expiredRef = useRef(false);
  onExpireRef.current = onExpire;

  useEffect(() => {
    setElapsed(elapsedSeconds);
  }, [elapsedSeconds, isPaused]);

  useEffect(() => {
    if (isPaused) return undefined;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const timeLeft = Math.max(0, durationMinutes * 60 - elapsed);

  useEffect(() => {
    if (timeLeft === 0 && !expiredRef.current) {
      expiredRef.current = true;
      onExpireRef.current?.();
    }
  }, [timeLeft]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  const colorClass = timeLeft <= 120 ? "text-danger" : timeLeft <= 300 ? "text-warning" : "text-text-muted";

  return (
    <div className={cn("flex items-center gap-2 font-mono text-lg font-medium tabular-nums", colorClass)} role="timer" aria-label={`${minutes} minutes ${seconds} seconds remaining`}>
      <Clock size={18} aria-hidden="true" />
      <span>{formattedTime}</span>
    </div>
  );
}
