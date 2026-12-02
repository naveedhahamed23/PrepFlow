export default function PlannerHeader({ children }) {
  return (
    <header className="grid gap-5 border-b border-bg-border pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)] lg:items-center lg:gap-8">
      <div className="min-w-0">
        <p className="pf-eyebrow">Learning workspace / Schedule</p>
        <h1 className="pf-page-title">Study planner</h1>
        <p className="pf-page-lead">Organize study tasks across today, the week, and the month.</p>
      </div>
      <div className="min-w-0">{children}</div>
    </header>
  );
}
