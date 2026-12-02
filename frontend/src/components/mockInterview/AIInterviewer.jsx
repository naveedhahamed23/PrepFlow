import { motion } from "framer-motion";
import { cn } from "../../utils/cn";

const stateLabels = {
  idle: "Ready",
  thinking: "Interviewer is thinking",
  processing: "Processing your answer",
  transcribing: "Transcribing your answer",
  speaking: "Interviewer is speaking",
  listening: "Recording your answer",
};

const bars = [14, 25, 18, 30, 12];

export default function AIInterviewer({ state = "idle", message = "" }) {
  const active = state === "speaking" || state === "listening";
  return (
    <section className="flex flex-col items-center text-center" aria-label="AI interviewer">
      <div className="relative flex size-36 items-center justify-center sm:size-44">
        <motion.div
          animate={active ? { scale: [1, 1.035, 1] } : { scale: 1 }}
          transition={{ duration: 1.8, repeat: active ? Infinity : 0, ease: "easeInOut" }}
          className={cn(
            "absolute inset-0 rounded-full border",
            state === "listening" ? "border-danger/60" : "border-primary-light/35",
          )}
          aria-hidden="true"
        />
        <div className={cn(
          "flex size-28 items-center justify-center rounded-full border border-bg-border bg-bg-card sm:size-32",
          state === "speaking" && "border-primary-light/60",
          state === "listening" && "border-danger/50",
        )}>
          <div className="flex h-8 items-center gap-1" aria-hidden="true">
            {bars.map((height, index) => (
              <motion.span
                key={height + index}
                animate={state === "speaking" ? { scaleY: [0.55, 1, 0.65] } : { scaleY: 0.55 }}
                transition={{ duration: 0.7, repeat: state === "speaking" ? Infinity : 0, delay: index * 0.08 }}
                className="w-1.5 origin-center rounded-full bg-primary-light"
                style={{ height }}
              />
            ))}
          </div>
        </div>
      </div>
      <p className="mt-4 text-sm font-medium text-text" aria-live="polite">{stateLabels[state] || stateLabels.idle}</p>
      {message && (
        <p className="mt-5 max-w-2xl whitespace-pre-wrap text-lg leading-8 text-text sm:text-xl">
          {message}
        </p>
      )}
    </section>
  );
}
