import { useState } from "react";
import { Lightbulb, RefreshCw } from "lucide-react";
import { STUDY_TIPS } from "../../data/studyPlannerData";

export default function StudyTipCard() {
  const [tipIndex, setTipIndex] = useState(0);

  const handleNextTip = () => {
    setTipIndex((prev) => (prev + 1) % STUDY_TIPS.length);
  };

  return (
    <section
      aria-label="Study tip"
      className="relative min-w-0 overflow-hidden rounded-xl border border-[#1E2D45] bg-[#0D1424] p-4 shadow-sm sm:p-5"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
            <Lightbulb size={16} />
          </div>
          <h2 className="text-sm font-bold text-white">Study Tip</h2>
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary-light">
            New
          </span>
        </div>

        <button
          onClick={handleNextTip}
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          title="Show another study tip"
          aria-label="Show another study tip"
        >
          <RefreshCw size={15} />
        </button>
      </div>

      <p className="mt-3 text-sm leading-6 text-text-muted">
        &ldquo;{STUDY_TIPS[tipIndex]}&rdquo;
      </p>
    </section>
  );
}
