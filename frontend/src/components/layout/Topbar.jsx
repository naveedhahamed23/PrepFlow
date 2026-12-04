import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, Search, Bell, Command, Flame, ChevronDown, UserRound, Settings, LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCommandPalette } from "../../context/CommandPaletteContext";
import Avatar from "../ui/Avatar";
import NotificationCenter from "./NotificationCenter";

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { setOpen } = useCommandPalette();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const profileButtonRef = useRef(null);

  useEffect(() => {
    if (!profileOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
        profileButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen]);

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-bg-border bg-bg/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open navigation"
        className="flex h-10 w-10 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-hover hover:text-text md:hidden"
      >
        <Menu size={20} />
      </button>

      <button
        onClick={() => setOpen(true)}
        aria-label="Search PrepFlow"
        className="hidden h-10 w-full max-w-lg items-center gap-3 rounded-md border border-bg-border bg-bg-card px-3.5 text-sm text-text-muted transition-colors hover:border-primary/50 focus-visible:outline-none md:flex"
      >
        <Search size={14} className="shrink-0" />
        <span className="flex-1 text-left text-[13px]">Search problems, topics, interviews</span>
        <kbd className="flex items-center gap-0.5 rounded border border-bg-border bg-bg px-1.5 py-0.5 text-[11px] text-text-subtle">
          <Command size={9} />K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-2 md:gap-2.5">
        <button
          onClick={() => setOpen(true)}
          aria-label="Search PrepFlow"
          className="flex h-10 w-10 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-hover hover:text-text md:hidden"
        >
          <Search size={18} />
        </button>

        <div className="relative">
          <button
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="flex h-10 w-10 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-hover hover:text-text"
          >
            <Bell size={18} />
          </button>
          <NotificationCenter open={notifOpen} onClose={() => setNotifOpen(false)} />
        </div>

        {Number.isFinite(user?.streak) && user.streak > 0 && (
          <div className="hidden items-center gap-2 border-l border-bg-border pl-3 text-xs font-medium text-warning sm:flex">
            <Flame size={15} aria-hidden="true" />
            {user.streak} day streak
          </div>
        )}

        <div ref={profileRef} className="relative border-l border-bg-border pl-3">
          <button
            ref={profileButtonRef}
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            aria-label="Open account menu"
            aria-expanded={profileOpen}
            aria-controls="account-menu"
            className="flex min-h-10 items-center gap-2 rounded-md px-1.5 text-left transition-colors hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Avatar src={user?.avatar} name={user?.name || "Your account"} size="sm" />
            <span className="hidden max-w-32 truncate text-[13px] font-medium text-text sm:block">
              {user?.name?.split(" ")[0] || "Your account"}
            </span>
            <ChevronDown size={14} className="text-text-muted" aria-hidden="true" />
          </button>

          {profileOpen && (
            <div
              id="account-menu"
              className="absolute right-0 top-full z-50 mt-2 w-60 rounded-lg border border-bg-border bg-bg-card p-1.5 shadow-xl"
            >
              <div className="border-b border-bg-border px-3 py-2.5">
                <p className="truncate text-sm font-semibold text-text">{user?.name || "Your account"}</p>
                {user?.email && <p className="mt-0.5 truncate text-xs text-text-muted">{user.email}</p>}
              </div>
              <Link
                to="/app/profile"
                onClick={() => setProfileOpen(false)}
                className="flex min-h-10 items-center gap-2.5 rounded-md px-3 text-sm text-text-muted transition-colors hover:bg-bg-hover hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <UserRound size={16} aria-hidden="true" />
                Profile
              </Link>
              <Link
                to="/app/settings"
                onClick={() => setProfileOpen(false)}
                className="flex min-h-10 items-center gap-2.5 rounded-md px-3 text-sm text-text-muted transition-colors hover:bg-bg-hover hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Settings size={16} aria-hidden="true" />
                Settings
              </Link>
              <div className="my-1 border-t border-bg-border" />
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-10 w-full items-center gap-2.5 rounded-md px-3 text-left text-sm font-medium text-danger transition-colors hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <LogOut size={16} aria-hidden="true" />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
