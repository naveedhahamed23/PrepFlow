import { useEffect, useState } from "react";
import {
  Code,
  Calculator,
  Mic,
  FileText,
  Coffee,
  BookOpen,
  RotateCcw,
  CheckCircle2,
  Check,
  MoreVertical,
  Edit2,
  Trash2,
  Clock,
} from "lucide-react";
import { CATEGORIES } from "../../data/studyPlannerData";
import { cn } from "../../utils/cn";

const ICON_MAP = {
  Code,
  Calculator,
  Mic,
  FileText,
  Coffee,
  BookOpen,
  RotateCcw,
  CheckCircle: CheckCircle2,
};

const PRIORITY_CLASSES = {
  High: "border-rose-400/20 bg-rose-400/10 text-rose-200",
  Medium: "border-amber-400/20 bg-amber-400/10 text-amber-200",
  Low: "border-slate-400/20 bg-slate-400/10 text-slate-300",
};

export default function TaskCard({
  task,
  onToggleComplete,
  onEditTask,
  onDeleteTask,
  compact = false,
}) {
  const [showMenu, setShowMenu] = useState(false);
  const categoryConfig = CATEGORIES[task.category] || CATEGORIES.Other;
  const CategoryIcon = ICON_MAP[categoryConfig.iconName] || CheckCircle2;

  useEffect(() => {
    if (!showMenu) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setShowMenu(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showMenu]);

  const menuActions = (
    <>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setShowMenu(false);
          onEditTask(task);
        }}
        className="flex min-h-9 w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs text-text-muted transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      >
        <Edit2 size={14} />
        <span>Edit task</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setShowMenu(false);
          onDeleteTask(task.id);
        }}
        className="flex min-h-9 w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs text-rose-300 transition-colors hover:bg-rose-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-400"
      >
        <Trash2 size={14} />
        <span>Delete task</span>
      </button>
    </>
  );

  const completionButton = (
    <button
      type="button"
      onClick={() => onToggleComplete(task.id)}
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        task.completed
          ? "border-emerald-400/30 bg-emerald-400 text-slate-950 hover:bg-emerald-300"
          : "border-[#52627B] text-transparent hover:border-emerald-300 hover:bg-emerald-400/10"
      )}
      title={task.completed ? "Mark incomplete" : "Mark complete"}
      aria-label={`${task.completed ? "Mark incomplete" : "Mark complete"}: ${task.title}`}
      aria-pressed={Boolean(task.completed)}
    >
      <Check size={15} strokeWidth={3} className={task.completed ? "" : "opacity-0"} />
    </button>
  );

  const menuToggleButton = (
    <button
      type="button"
      onClick={() => setShowMenu((open) => !open)}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      aria-label={`More actions for ${task.title}`}
      aria-haspopup="menu"
      aria-expanded={showMenu}
    >
      <MoreVertical size={16} />
    </button>
  );

  const actionMenu = compact ? menuToggleButton : (
    <div className="relative shrink-0">
      {menuToggleButton}
      {showMenu && (
        <>
          <button
            type="button"
            aria-label="Close task actions"
            className="fixed inset-0 z-20 cursor-default"
            onClick={() => setShowMenu(false)}
          />
          <div role="menu" className="absolute right-0 top-full z-30 mt-1 min-w-[9rem] rounded-lg border border-[#263650] bg-[#080F1D] p-1 shadow-xl">
            {menuActions}
          </div>
        </>
      )}
    </div>
  );

  const categoryLabel = (
    <span
      className="inline-flex max-w-full items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold"
      style={{
        backgroundColor: categoryConfig.bg,
        color: categoryConfig.color,
        borderColor: categoryConfig.border,
      }}
    >
      <span className="truncate">{categoryConfig.label}</span>
    </span>
  );
  const priorityLabel = (
    <span className={cn("inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold", PRIORITY_CLASSES[task.priority] || PRIORITY_CLASSES.Medium)}>
      {task.priority || "Medium"}
    </span>
  );

  if (compact) {
    return (
      <article
        className={cn(
          "group min-w-0 rounded-lg border bg-[#080F1D] p-2.5 transition-colors hover:border-blue-400/40 hover:bg-[#101A2B]",
          task.completed ? "border-[#29364B]" : "border-[#1E2D45]"
        )}
        style={{ borderLeftWidth: "3px", borderLeftColor: categoryConfig.color }}
      >
        <div className="flex min-w-0 items-start justify-between gap-1.5">
          <h4 className={cn(
            "min-w-0 flex-1 break-words text-xs font-semibold leading-4 [overflow-wrap:anywhere]",
            task.completed ? "text-slate-300 line-through decoration-slate-500/70" : "text-white"
          )}>
            {task.title}
          </h4>
          <div className="flex shrink-0 items-center gap-0.5">
            {completionButton}
            {actionMenu}
          </div>
        </div>
        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1.5">
          {categoryLabel}
          {priorityLabel}
          <span className="ml-auto whitespace-nowrap text-[10px] font-medium tabular-nums text-text-muted">
            {task.duration || "—"}
          </span>
        </div>
        {showMenu && (
          <div role="menu" className="mt-2 flex flex-col border-t border-[#1E2D45] pt-1">
            {menuActions}
          </div>
        )}
      </article>
    );
  }

  return (
    <article
      className={cn(
        "group relative flex min-w-0 items-start gap-3 rounded-xl border bg-[#0D1424] p-3.5 transition-colors hover:bg-[#111A2E]",
        task.completed
          ? "border-[#29364B] hover:border-emerald-400/30"
          : "border-[#1E2D45] shadow-sm hover:border-blue-500/40"
      )}
      style={{ borderLeftWidth: "4px", borderLeftColor: categoryConfig.color }}
    >
      <div
        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
        style={{
          backgroundColor: categoryConfig.bg,
          color: categoryConfig.color,
          border: `1px solid ${categoryConfig.border}`,
        }}
        aria-hidden="true"
      >
        <CategoryIcon size={18} />
      </div>

      <div className="min-w-0 flex-1">
        <h4 className={cn(
          "break-words text-sm font-semibold leading-5 [overflow-wrap:anywhere]",
          task.completed ? "text-slate-300 line-through decoration-slate-500/70" : "text-white"
        )}>
          {task.title}
        </h4>
        {task.description && (
          <p className="mt-0.5 line-clamp-1 break-words text-xs text-text-muted">
            {task.description}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {categoryLabel}
          {priorityLabel}
          <span className="inline-flex items-center gap-1 text-[10px] font-medium tabular-nums text-text-muted">
            <Clock size={12} />
            {task.duration || "—"}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {completionButton}
        {actionMenu}
      </div>
    </article>
  );
}
