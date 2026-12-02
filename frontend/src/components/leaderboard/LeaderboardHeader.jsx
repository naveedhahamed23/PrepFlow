export default function LeaderboardHeader({ action }) {
  return (
    <header className="pf-page-header sm:items-start">
      <div className="min-w-0 flex-1">
        <p className="pf-eyebrow">Learning workspace / Community</p>
        <h1 className="pf-page-title">Leaderboard</h1>
        <p className="pf-page-lead">Compare recorded study progress and follow other learners.</p>
      </div>
      {action && <div className="w-full sm:w-auto sm:shrink-0">{action}</div>}
    </header>
  );
}
