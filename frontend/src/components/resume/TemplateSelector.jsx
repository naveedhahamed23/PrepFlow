import { cn } from "../../utils/cn";

const templates = [
  { id: "modern", name: "Modern", type: "blue" },
  { id: "minimal", name: "Minimal", type: "gray" },
  { id: "professional", name: "Professional", type: "dark" },
  { id: "creative", name: "Creative", type: "blue" },
  { id: "tech", name: "Tech", type: "sky" },
  { id: "elegant", name: "Elegant", type: "blue" },
];

export function TemplateSelector({ selectedTemplate, setSelectedTemplate }) {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-text">Templates</h2>
          <span className="text-xs text-text-muted">Choose a template that fits your style.</span>
        </div>
      </div>

      <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
        {templates.map((tpl) => {
          const isActive = selectedTemplate === tpl.id;
          const accent = {
            modern: "bg-blue-600",
            minimal: "bg-slate-500",
            professional: "bg-slate-900",
            creative: "bg-sky-500",
            tech: "bg-cyan-600",
            elegant: "bg-amber-700",
          }[tpl.id];
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setSelectedTemplate(tpl.id)}
              aria-pressed={isActive}
              aria-label={`Use ${tpl.name} template`}
              className={cn(
                "group overflow-hidden rounded-xl border p-1 text-left transition-all",
                isActive
                  ? "border-primary bg-primary/10 shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                  : "border-bg-border/60 bg-bg-card hover:border-bg-border hover:bg-bg-hover"
              )}
            >
              <div className="mb-1.5 flex aspect-[1/1.2] flex-col gap-1.5 rounded-lg bg-white p-2 transition-opacity group-hover:opacity-100">
                <div className={`h-5 w-full rounded-sm ${accent}`} />
                <div className="h-1 w-2/3 rounded-full bg-slate-700" />
                <div className="h-1 w-full rounded-full bg-slate-200" />
                <div className="h-1 w-4/5 rounded-full bg-slate-200" />
                <div className="mt-1 flex gap-1">
                  <div className="flex-1 space-y-1">
                    <div className="h-1 w-full rounded-full bg-slate-300" />
                    <div className="h-1 w-full rounded-full bg-slate-200" />
                    <div className="h-1 w-3/4 rounded-full bg-slate-200" />
                  </div>
                  <div className="w-1/3 space-y-1 border-l border-slate-200 pl-1">
                    <div className="h-1 w-full rounded-full bg-slate-300" />
                    <div className="h-1 w-4/5 rounded-full bg-slate-200" />
                  </div>
                </div>
              </div>
              <p className={cn(
                "text-[11px] text-center font-medium transition-colors",
                isActive ? "text-primary" : "text-text-muted group-hover:text-text"
              )}>
                {tpl.name}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
