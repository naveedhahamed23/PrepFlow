import { cn } from "../../utils/cn";

export default function Card({ children, className, hover = true, glass = false, ...props }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[#1E2D45] bg-[#0D1424]",
        "shadow-card",
        glass ? "glass" : "",
        hover && "card-hover",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function ChartCard({ title, subtitle, action, children, className }) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-text">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="flex-1">{children}</div>
    </Card>
  );
}
