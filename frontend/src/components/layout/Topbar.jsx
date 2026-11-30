import { useState } from "react";
import { Menu, Search, Bell, Command, Flame } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCommandPalette } from "../../context/CommandPaletteContext";
import Avatar from "../ui/Avatar";
import NotificationCenter from "./NotificationCenter";

export default function Topbar({ onMenuClick }) {
  const { user } = useAuth();
  const { setOpen } = useCommandPalette();
  const [notifOpen, setNotifOpen] = useState(false);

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

        <div className="flex items-center gap-2 border-l border-bg-border pl-3">
          <Avatar src={user?.avatar} name={user?.name || "Your account"} size="sm" />
          <span className="hidden max-w-32 truncate text-[13px] font-medium text-text sm:block">
            {user?.name?.split(" ")[0] || "Your account"}
          </span>
        </div>
      </div>
    </header>
  );
}
