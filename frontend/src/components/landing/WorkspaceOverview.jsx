const workspaces = [
  { index: "01", name: "DSA tracker", description: "Organize problems by topic and difficulty." },
  { index: "02", name: "Study planner", description: "Keep study tasks and goals in one schedule." },
  { index: "03", name: "Aptitude", description: "Review topic progress and saved accuracy." },
  { index: "04", name: "Analytics", description: "See trends from activity recorded in your account." },
];

export default function WorkspaceOverview() {
  return (
    <section id="workspaces" className="border-y border-bg-border bg-bg-card/30 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16">
          <div className="max-w-md">
            <p className="pf-eyebrow">One preparation workspace</p>
            <h2 className="text-3xl font-semibold tracking-tight text-text sm:text-4xl">A connected learning workspace.</h2>
            <p className="mt-4 text-sm leading-6 text-text-muted">
              Move between practice, planning, and progress without maintaining separate spreadsheets.
            </p>
          </div>
          <div className="divide-y divide-bg-border border-y border-bg-border">
            {workspaces.map((workspace) => (
              <div key={workspace.index} className="grid gap-2 py-4 sm:grid-cols-[3rem_minmax(8rem,0.7fr)_minmax(0,1fr)] sm:items-baseline sm:gap-4">
                <span className="font-mono text-xs text-primary-light">{workspace.index}</span>
                <h3 className="text-sm font-semibold text-text">{workspace.name}</h3>
                <p className="text-sm text-text-muted">{workspace.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
