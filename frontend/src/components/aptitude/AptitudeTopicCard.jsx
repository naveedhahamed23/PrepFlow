import { ArrowUpRight, CircleCheck, CircleHelp } from "lucide-react";
import { Link } from "react-router-dom";

export default function AptitudeTopicCard({ topic, index }) {
  const accuracy = Number.isFinite(topic.accuracy) ? `${topic.accuracy}% accuracy` : "Not practiced yet";

  return (
    <Link
      to={`/app/aptitude/topics/${topic.id}`}
      className="group flex min-h-40 flex-col rounded-lg border border-bg-border bg-bg-card p-5 transition duration-150 hover:-translate-y-0.5 hover:border-primary/35 hover:bg-bg-card-2 focus-visible:outline-primary"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-bg-hover text-xs font-medium tabular-nums text-text-muted">
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="min-w-0">
          <h3 className="font-medium text-text">{topic.name}</h3>
          <p className="mt-1 text-sm leading-5 text-text-muted">{topic.description}</p>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4 text-xs text-text-muted">
        <span className="inline-flex items-center gap-1.5">
          <CircleHelp size={14} aria-hidden="true" />
          {topic.availableQuestions} questions
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CircleCheck size={14} aria-hidden="true" />
          {accuracy}
        </span>
        <span>{topic.questionsAttempted || 0} answered · {topic.testsCompleted || 0} tests</span>
      </div>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary-light">
        Practice topic
        <ArrowUpRight size={15} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
