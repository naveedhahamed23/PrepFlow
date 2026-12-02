import { ArrowUpRight, BarChart3, BookOpen, Brain, Calculator } from "lucide-react";
import { Link } from "react-router-dom";

const categoryIcons = {
  "quantitative-aptitude": Calculator,
  "logical-reasoning": Brain,
  "verbal-ability": BookOpen,
  "data-interpretation": BarChart3,
};

export default function AptitudeCategoryCard({ category }) {
  const Icon = categoryIcons[category.slug] || BookOpen;
  const attemptedTopicCount = Number.isFinite(category.attemptedTopicCount)
    ? category.attemptedTopicCount
    : null;

  return (
    <Link
      to={`/app/aptitude/${category.slug}`}
      className="group flex min-h-52 flex-col rounded-lg border border-bg-border bg-bg-card p-5 transition duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-bg-card-2 focus-visible:outline-primary"
      aria-label={`View topics in ${category.name}`}
    >
      <div className="flex items-start justify-between gap-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-md border border-primary/20 bg-primary/10 text-primary-light">
          <Icon size={19} aria-hidden="true" />
        </span>
        <span className="rounded-full border border-bg-border px-2.5 py-1 text-xs tabular-nums text-text-muted">
          {category.topicCount} {category.topicCount === 1 ? "topic" : "topics"}
        </span>
      </div>

      <div className="mt-5">
        <h3 className="text-base font-semibold tracking-tight text-text">{category.name}</h3>
        <p className="mt-2 text-sm leading-5 text-text-muted">{category.description}</p>
        {attemptedTopicCount !== null && (
          <p className="mt-3 text-xs text-text-muted">
            {attemptedTopicCount} {attemptedTopicCount === 1 ? "topic attempted" : "topics attempted"}
          </p>
        )}
      </div>

      <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-medium text-primary-light">
        View topics
        <ArrowUpRight size={15} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
