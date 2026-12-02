import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownWideNarrow,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Medal,
  Search,
  Trophy,
  UserPlus,
  X,
} from "lucide-react";
import Avatar from "../components/ui/Avatar";
import LeaderboardHeader from "../components/leaderboard/LeaderboardHeader";
import leaderboardService from "../services/leaderboardService";
import { useAuth } from "../context/AuthContext";

const panel = "pf-panel";
const scopes = [["global", "Global"], ["following", "Following"], ["college", "College"]];
const periods = [["weekly", "Weekly"], ["monthly", "Monthly"], ["all-time", "All time"]];
const podiumStyle = {
  1: "border-amber-400/35 bg-gradient-to-b from-amber-500/10 via-[#101827] to-[#0D1424] md:order-2 md:-translate-y-3",
  2: "border-slate-400/25 bg-gradient-to-b from-slate-400/5 to-[#0D1424] md:order-1 md:translate-y-3",
  3: "border-orange-500/25 bg-gradient-to-b from-orange-500/5 to-[#0D1424] md:order-3 md:translate-y-3",
};
const medalTone = { 1: "text-amber-300", 2: "text-slate-300", 3: "text-orange-400" };

function formatXp(value) {
  return Number(value || 0).toLocaleString();
}

function formatStudy(minutes) {
  if (!minutes) return "0h";
  if (minutes < 60) return `${minutes}m`;
  return `${(minutes / 60).toFixed(1)}h`;
}

function dateForDisplay(date) {
  return new Date(`${date}T12:00:00Z`);
}

function formatWeekday(date) {
  return dateForDisplay(date).toLocaleDateString("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
  });
}

function formatDayOfMonth(date) {
  return dateForDisplay(date).toLocaleDateString("en-US", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
  });
}

function Metric({ label, value }) {
  return <div className="min-w-0 rounded-xl border border-[#1E2D45]/70 bg-[#080C14]/65 px-3 py-2.5">
    <p className="truncate text-lg font-bold text-white">{value}</p>
    <p className="truncate text-[11px] text-text-muted">{label}</p>
  </div>;
}

function XpExplanation({ scoreFormula }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return <div ref={containerRef} className="relative flex w-full justify-end sm:w-auto">
    <button
      ref={triggerRef}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? "leaderboard-xp-explanation" : undefined}
      onClick={() => setOpen((currentOpen) => !currentOpen)}
      className="pf-control min-h-10 gap-2 whitespace-nowrap border-[#263650] bg-[#0D1424] text-xs text-text hover:border-primary/50 hover:text-white"
    >
      <Info size={15} className="text-blue-300" aria-hidden="true" />
      <span>How XP Works</span>
    </button>
    {open && <div
      id="leaderboard-xp-explanation"
      role="dialog"
      aria-modal="false"
      aria-labelledby="leaderboard-xp-title"
      className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-[#263650] bg-bg-card p-4 text-left shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="leaderboard-xp-title" className="text-sm font-bold text-white">How XP Works</h2>
        <button
          type="button"
          onClick={close}
          aria-label="Close XP explanation"
          className="rounded-md p-1 text-text-muted transition-colors hover:bg-white/5 hover:text-white"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-text-muted">{scoreFormula}</p>
      <p className="mt-2 text-[11px] leading-relaxed text-text-muted">Weekly and monthly XP uses saved event dates. Reopening a task does not remove XP already earned. Older records without a completion timestamp count toward lifetime XP only.</p>
    </div>}
  </div>;
}

function FollowButton({ following, pending, username, onClick }) {
  return <button
    type="button"
    onClick={onClick}
    disabled={pending}
    aria-label={`${following ? "Unfollow" : "Follow"} @${username}`}
    className={`inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-wait disabled:opacity-50 ${following ? "border-[#263650] bg-[#101827] text-text-muted hover:border-rose-500/35 hover:text-rose-300" : "border-blue-500/35 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20"}`}
  >
    {following ? <><Check size={13} />Following</> : <><UserPlus size={13} />Follow</>}
  </button>;
}

function PodiumCard({ entry, period, onFollow, pending }) {
  return <article className={`relative flex min-w-0 flex-col items-center rounded-2xl border p-4 text-center transition-colors ${podiumStyle[entry.rank] || "border-[#1E2D45] bg-[#0D1424]"} ${entry.currentUser ? "ring-1 ring-blue-400/30" : ""}`}>
    <div className={`absolute -top-3 left-1/2 flex h-7 w-8 -translate-x-1/2 items-center justify-center rounded-lg border border-current/20 bg-[#0B1320] text-sm font-black ${medalTone[entry.rank]}`}>
      {entry.rank === 1 ? <Trophy size={15} /> : <Medal size={16} />}
    </div>
    <div className="mt-2 flex w-full items-center justify-between gap-2">
      <span className={`text-xs font-bold ${medalTone[entry.rank]}`}>#{entry.rank}</span>
      {entry.currentUser ? <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-bold text-blue-300">You</span> : <span className="h-5" />}
    </div>
    <Avatar name={entry.displayName} size="lg" className="mt-2" />
    <p className="mt-3 max-w-full truncate text-sm font-bold text-blue-200">@{entry.username}</p>
    <p className="max-w-full truncate text-xs text-text-muted">{entry.displayName}</p>
    <p className="mt-1 max-w-full truncate text-[11px] text-text-muted">{entry.college || "College not added"}</p>
    <span className="mt-2 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary-light">Level {entry.level}</span>
    <p className="mt-3 text-xl font-extrabold text-white">{formatXp(entry.xp)} <span className="text-xs font-semibold text-text-muted">XP</span></p>
    <p className="mb-3 text-[10px] uppercase tracking-[0.12em] text-text-muted">{period === "all-time" ? "All time" : period}</p>
    {!entry.currentUser && <FollowButton
      following={entry.following}
      pending={pending}
      username={entry.username}
      onClick={() => onFollow(entry)}
    />}
  </article>;
}

export default function Leaderboard() {
  const { user } = useAuth();
  const [scope, setScope] = useState("global");
  const [period, setPeriod] = useState("all-time");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [followError, setFollowError] = useState("");
  const [pendingFollowIds, setPendingFollowIds] = useState(() => new Set());
  const pendingFollowIdsRef = useRef(new Set());
  const requestId = useRef(0);

  const load = useCallback(async ({ silent = false } = {}) => {
    const currentRequest = ++requestId.current;
    if (!silent) setLoading(true);
    setError("");
    try {
      const result = await leaderboardService.getLeaderboard(scope, period, page, 10);
      if (currentRequest === requestId.current) setData(result);
    } catch {
      if (currentRequest === requestId.current) setError("We couldn’t load the leaderboard. Please try again.");
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [page, period, scope]);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") load({ silent: true });
    }, 20000);
    const refresh = () => load({ silent: true });
    const refreshOnVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("prepflow:leaderboard-refresh", refresh);
    document.addEventListener("visibilitychange", refreshOnVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("prepflow:leaderboard-refresh", refresh);
      document.removeEventListener("visibilitychange", refreshOnVisible);
      requestId.current += 1;
    };
  }, [load]);

  useEffect(() => {
    const trimmedQuery = query.trim();
    setFollowError("");
    if (!trimmedQuery) {
      setSearchResults([]);
      setSearchError("");
      setSearchLoading(false);
      return undefined;
    }
    let active = true;
    setSearchResults([]);
    setSearchLoading(true);
    setSearchError("");
    const timer = window.setTimeout(async () => {
      try {
        const results = await leaderboardService.searchUsers(trimmedQuery);
        if (active) setSearchResults(results);
      } catch {
        if (active) setSearchError("People search is unavailable right now. Please try again.");
      } finally {
        if (active) setSearchLoading(false);
      }
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const toggleFollow = async (person) => {
    const id = person.id || person.userId;
    if (!id || pendingFollowIdsRef.current.has(id)) return;
    pendingFollowIdsRef.current.add(id);
    setPendingFollowIds(new Set(pendingFollowIdsRef.current));
    setFollowError("");
    try {
      if (person.following) await leaderboardService.unfollowUser(id);
      else await leaderboardService.followUser(id);
      const nextFollowing = !person.following;
      setSearchResults((current) => current.map((candidate) => (candidate.id || candidate.userId) === id
        ? { ...candidate, following: nextFollowing }
        : candidate));
      await load({ silent: true });
    } catch (requestError) {
      setFollowError(requestError?.response?.data?.message || "Could not update this follow. Please try again.");
    } finally {
      pendingFollowIdsRef.current.delete(id);
      setPendingFollowIds(new Set(pendingFollowIdsRef.current));
    }
  };

  const changeScope = (nextScope) => {
    if (scope === nextScope) return;
    setPage(1);
    setScope(nextScope);
  };
  const changePeriod = (nextPeriod) => {
    if (period === nextPeriod) return;
    setPage(1);
    setPeriod(nextPeriod);
  };
  const current = data?.currentUser;
  const weeklyTotal = data?.weeklyProgress?.reduce((sum, day) => sum + day.xp, 0) || 0;
  const maxDailyXp = Math.max(1, ...(data?.weeklyProgress || []).map((day) => day.xp));
  const xpPerLevel = Math.max(1, Number(current?.xpPerLevel || 1000));
  const xpIntoLevel = Math.max(0, Number(current?.xpIntoLevel || 0));
  const nextLevelXp = Math.max(0, xpPerLevel - xpIntoLevel);
  const levelProgress = Math.min(100, (xpIntoLevel / xpPerLevel) * 100);
  const rankScopeLabel = scope === "college" ? "College rank" : scope === "following" ? "Circle rank" : "Global rank";

  return <div className="pf-page">
    <LeaderboardHeader action={data && <XpExplanation scoreFormula={data.scoreFormula} />} />

    <section className={`${panel} flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between`}>
      <div className="min-w-0">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">Leaderboard scope</p>
        <div className="hide-scrollbar flex w-full max-w-full gap-1 overflow-x-auto rounded-xl border border-[#1E2D45] bg-[#080C14]/70 p-1" role="tablist" aria-label="Leaderboard scope">
          {scopes.map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={scope === value} onClick={() => changeScope(value)} className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${scope === value ? "bg-blue-600 text-white shadow-[0_4px_16px_-5px_rgba(37,99,235,0.7)]" : "text-text-muted hover:text-white"}`}>{label}</button>)}
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">Time period</p>
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-[#1E2D45] bg-[#080C14]/70 p-1">
            {periods.map(([value, label]) => <button key={value} type="button" onClick={() => changePeriod(value)} aria-pressed={period === value} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${period === value ? "bg-[#162642] text-blue-200" : "text-text-muted hover:text-white"}`}>{label}</button>)}
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-[#1E2D45] bg-[#080C14]/70 px-3.5 py-2.5 text-xs text-text-muted">
          <ArrowDownWideNarrow size={14} aria-hidden="true" />
          <span>Ranked by <strong className="font-semibold text-white">XP</strong></span>
        </div>
      </div>
    </section>

    {error && <div role="alert" className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200"><span>{error}</span><button onClick={() => load()} className="font-semibold underline">Try again</button></div>}
    {followError && <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{followError}</div>}

    {loading ? <div className="grid grid-cols-1 gap-5 lg:grid-cols-12"><div className="space-y-5 lg:col-span-8"><div className={`${panel} h-60 animate-pulse`} /><div className={`${panel} h-64 animate-pulse`} /></div><aside className="space-y-5 lg:col-span-4"><div className={`${panel} h-64 animate-pulse`} /><div className={`${panel} h-40 animate-pulse`} /><div className={`${panel} h-52 animate-pulse`} /></aside></div> : data && <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <main className="min-w-0 space-y-5 lg:col-span-8">
        <section className={panel}>
          <div className="mb-5 flex items-start justify-between gap-3">
            <div><h2 className="text-base font-bold text-white">{scope === "college" ? data.collegeScope || "College leaderboard" : scope === "following" ? "Your circle" : "Global leaderboard"}</h2><p className="mt-1 text-xs text-text-muted">{data.totalUsers.toLocaleString()} learners · {period === "all-time" ? "all-time XP" : `${period} XP earned`}</p></div>
            <Trophy size={21} className="shrink-0 text-amber-300" />
          </div>
          {data.topThree.length ? <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {data.topThree.map((entry) => <PodiumCard
              key={entry.userId}
              entry={entry}
              period={period}
              onFollow={toggleFollow}
              pending={pendingFollowIds.has(entry.userId)}
            />)}
          </div> : <div className="rounded-xl border border-dashed border-[#263650] bg-[#080C14]/40 px-5 py-9 text-center"><Medal className="mx-auto text-blue-300/70" size={25} /><p className="mt-3 text-sm font-semibold text-white">{scope === "college" && !data.collegeScope ? "Add your college to see your college leaderboard." : scope === "following" ? "Follow learners to build your circle." : period !== "all-time" ? `No ${period} XP activity yet.` : "No learners have recorded activity yet."}</p><p className="mt-1 text-xs text-text-muted">{scope === "following" ? "Yourself and followed learners with XP will appear here." : "XP comes from saved DSA solves and completed study tasks."}</p></div>}
        </section>

        <section className={`${panel} overflow-hidden`}>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-base font-bold text-white">Rankings</h2><p className="mt-1 text-xs text-text-muted">Ties are ordered by username, then account ID.</p></div><span className="text-[11px] text-text-muted">{period === "all-time" ? "Lifetime XP" : `${period} XP earned`}</span></div>
          {data.entries.length ? <div className="overflow-x-auto" role="region" aria-label="Leaderboard rankings table" tabIndex={0}><table className="w-full min-w-[760px] text-left text-xs"><thead className="border-b border-[#1E2D45] text-[10px] uppercase tracking-wide text-text-muted"><tr><th className="px-3 py-3">Rank</th><th className="px-3 py-3">Learner</th><th className="px-3 py-3">College</th><th className="px-3 py-3 text-right">Level</th><th className="px-3 py-3 text-right">XP</th><th className="px-3 py-3 text-right">DSA solved</th><th className="px-3 py-3 text-right">Study time</th><th className="px-3 py-3 text-right">Action</th></tr></thead><tbody>{data.entries.map((entry) => <tr key={entry.userId} className={`border-b border-[#1E2D45]/60 text-text last:border-0 ${entry.currentUser ? "bg-blue-500/[0.08] shadow-[inset_3px_0_0_rgba(96,165,250,0.8)]" : "hover:bg-white/[0.02]"}`}>
            <td className={`px-3 py-3 font-bold ${entry.rank === 1 ? "text-amber-300" : entry.rank === 2 ? "text-slate-300" : entry.rank === 3 ? "text-orange-400" : "text-text-muted"}`}>#{entry.rank}</td>
            <td className="max-w-[205px] px-3 py-3"><div className="flex items-center gap-2.5"><Avatar name={entry.displayName} size="sm" /><div className="min-w-0"><p className="truncate font-semibold text-blue-200">@{entry.username}{entry.currentUser && <span className="ml-1.5 rounded-full bg-blue-500/10 px-1.5 py-0.5 text-[9px] text-blue-300">You</span>}</p><p className="truncate text-[10px] text-text-muted">{entry.displayName}</p></div></div></td>
            <td className="max-w-[150px] truncate px-3 py-3 text-text-muted">{entry.college || "—"}</td>
            <td className="px-3 py-3 text-right"><span className="rounded-md border border-primary/20 bg-primary/10 px-2 py-1 font-semibold text-primary-light">{entry.level}</span></td>
            <td className="px-3 py-3 text-right font-bold text-white">{formatXp(entry.xp)}</td>
            <td className="px-3 py-3 text-right">{entry.dsaSolved}</td>
            <td className="px-3 py-3 text-right">{formatStudy(entry.studyMinutes)}</td>
            <td className="px-3 py-3 text-right">{entry.currentUser ? <span className="text-[10px] font-semibold text-blue-200">You</span> : <FollowButton following={entry.following} pending={pendingFollowIds.has(entry.userId)} username={entry.username} onClick={() => toggleFollow(entry)} />}</td>
          </tr>)}</tbody></table></div> : <p className="py-8 text-center text-sm text-text-muted">No ranked learners for these filters yet.</p>}
          {data.totalPages > 1 && <div className="mt-4 flex items-center justify-between border-t border-[#1E2D45]/60 pt-4 text-xs text-text-muted"><span>{data.totalUsers.toLocaleString()} learners · page {data.page} of {data.totalPages}</span><div className="flex gap-2"><button aria-label="Previous page" disabled={data.page <= 1} onClick={() => setPage((currentPage) => currentPage - 1)} className="rounded-lg border border-[#1E2D45] p-2 disabled:opacity-40"><ChevronLeft size={15} /></button><button aria-label="Next page" disabled={data.page >= data.totalPages} onClick={() => setPage((currentPage) => currentPage + 1)} className="rounded-lg border border-[#1E2D45] p-2 disabled:opacity-40"><ChevronRight size={15} /></button></div></div>}
        </section>
      </main>

      <aside className="min-w-0 space-y-5 lg:col-span-4">
        <section className={`${panel} overflow-hidden`}>
          <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold text-white">Your Rank</p><p className="mt-1 text-xs text-text-muted">{rankScopeLabel} · {period === "all-time" ? "all-time" : period}</p></div>{current ? <span className="text-right"><span className="block text-[10px] font-semibold uppercase tracking-wide text-text-muted">{rankScopeLabel}</span><span className="block text-2xl font-black text-white">{data.currentUserRank > 0 ? `#${data.currentUserRank}` : "—"}</span></span> : null}</div>
          {current ? <><div className="mt-4 flex items-center gap-3"><Avatar name={current.displayName} size="lg" /><div className="min-w-0"><p className="truncate text-sm font-bold text-white">{current.displayName}</p><p className="truncate text-xs text-blue-300">@{current.username}</p>{current.college && <p className="mt-0.5 truncate text-[10px] text-text-muted">{current.college}</p>}</div><span className="ml-auto shrink-0 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary-light">Level {current.level}</span></div>
            <div className="mt-5 flex items-end justify-between gap-2"><div><p className="text-xs font-semibold text-text-muted">Progress to level {current.level + 1}</p><p className="mt-1 text-lg font-extrabold text-white">{formatXp(xpIntoLevel)} <span className="text-xs font-medium text-text-muted">/ {formatXp(xpPerLevel)} XP</span></p></div><p className="text-right text-[10px] text-text-muted"><span className="block font-semibold text-blue-200">{formatXp(nextLevelXp)} XP</span>to next level</p></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#1A2940]" role="progressbar" aria-label="Progress to next level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(levelProgress)}><div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400 transition-[width] duration-500" style={{ width: `${levelProgress}%` }} /></div>
            <p className="mt-1.5 text-right text-[10px] text-text-muted">{formatXp(current.lifetimeXp)} lifetime XP</p>
            <div className="mt-4 grid grid-cols-3 gap-2"><Metric label="DSA solved" value={current.dsaSolved} /><Metric label="Study time" value={formatStudy(current.studyMinutes)} /><Metric label="Tasks done" value={current.tasksCompleted} /></div>
          </> : <div className="mt-5 rounded-xl border border-dashed border-[#263650] px-4 py-5 text-center text-sm text-text-muted">{scope === "college" && !data.collegeScope ? "Add your college to join its leaderboard." : "No XP rank for this view yet. Earn XP from a DSA solve or completed study task."}</div>}
        </section>

        <section className={panel}>
          <div className="flex items-start justify-between gap-2"><div><h2 className="text-sm font-bold text-white">Weekly XP</h2><p className="mt-1 text-xs text-text-muted">Daily XP · Asia/Kolkata</p></div><span className="text-sm font-bold text-primary-light">{formatXp(weeklyTotal)} XP total</span></div>
          {(data.weeklyProgress || []).length === 7 ? <div className="mt-4" aria-label="Current week XP by day">
            {weeklyTotal === 0 && <p className="mb-2 text-[11px] text-text-muted">No XP recorded yet this week. Zero-activity days are shown below.</p>}
            <div className="flex h-36 items-end justify-between gap-1.5 sm:gap-2" role="group" aria-label="Seven-day XP trend for this week">
              {data.weeklyProgress.map((day) => {
                const height = day.xp === 0 ? 3 : Math.max(8, Math.round((day.xp / maxDailyXp) * 92));
                const weekday = formatWeekday(day.date);
                const dayNumber = formatDayOfMonth(day.date);
                const fullDate = dateForDisplay(day.date).toLocaleDateString("en-US", { timeZone: "Asia/Kolkata", month: "short", day: "numeric" });
                return <div key={day.date} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" role="group" aria-label={`${weekday}, ${fullDate}: ${formatXp(day.xp)} XP`} title={`${weekday}, ${fullDate}: ${formatXp(day.xp)} XP`}>
                  <span className="min-h-3 text-[9px] font-medium text-text-muted">{formatXp(day.xp)}</span>
                  <div className={`w-full max-w-8 rounded-t-md ${day.xp ? "bg-gradient-to-t from-blue-700 to-sky-400" : "bg-[#17243A]"}`} style={{ height }} />
                  <span className="text-[9px] font-medium text-text-muted">{weekday}</span>
                  <span className="text-[9px] text-text-muted/70">{dayNumber}</span>
                </div>;
              })}
            </div>
          </div> : <div className="mt-4 rounded-xl border border-dashed border-[#263650] px-3 py-5 text-center text-xs text-text-muted">Weekly XP data is unavailable.</div>}
        </section>

        <section className={`${panel} min-w-0`}>
          <div className="mb-3">
            <h2 className="text-sm font-bold text-white">Find Friends</h2>
            <p className="mt-1 text-xs text-text-muted">Search public usernames and follow learners.</p>
          </div>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by username…"
              aria-label="Search by username"
              className="w-full rounded-xl border border-[#1E2D45] bg-[#080C14] py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-text-muted focus:border-blue-500 focus:outline-none"
            />
          </div>
          {query.trim() && <div className="mt-3 space-y-2" aria-live="polite">
            {searchLoading && <p className="text-xs text-text-muted">Searching…</p>}
            {searchError && <p role="alert" className="text-xs text-rose-300">{searchError}</p>}
            {!searchLoading && !searchError && !searchResults.length && <p className="text-xs text-text-muted">No users found for that username.</p>}
            {searchResults.map((person) => {
              const personId = person.id || person.userId;
              const isSelf = personId === user?.id;
              return <div key={personId} className="flex items-center gap-2 rounded-xl border border-[#1E2D45]/70 bg-[#080C14]/45 p-2.5"><Avatar name={person.name} size="sm" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-white">@{person.username}</p><p className="truncate text-[10px] text-text-muted">{person.name}{person.college ? ` · ${person.college}` : ""}</p></div>{isSelf ? <span className="text-[10px] text-text-muted">You</span> : <FollowButton following={person.following} pending={pendingFollowIds.has(personId)} username={person.username} onClick={() => toggleFollow(person)} />}</div>;
            })}
          </div>}
        </section>
      </aside>
    </div>}
  </div>;
}
