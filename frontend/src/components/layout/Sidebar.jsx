import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import {
  LayoutDashboard, Code2, Calculator, FileText, Mic, Bot,
  CalendarDays, User, Settings, Trophy, BarChart3, ChevronsLeft, ChevronsRight,
} from "lucide-react";
import BrandWordmark from "../BrandWordmark";
import { cn } from "../../utils/cn";

const navItems = [
  { label: "Dashboard", path: "/app/dashboard", icon: LayoutDashboard },
  { label: "DSA Tracker", path: "/app/dsa", icon: Code2 },
  { label: "Aptitude", path: "/app/aptitude", icon: Calculator },
  { label: "Resume Builder", path: "/app/resume", icon: FileText },
  { label: "Mock Interview", path: "/app/interview", icon: Mic },
  { label: "AI Assistant", path: "/app/assistant", icon: Bot },
  { label: "Study Planner", path: "/app/planner", icon: CalendarDays },
  { label: "Analytics", path: "/app/analytics", icon: BarChart3 },
  { label: "Leaderboard", path: "/app/leaderboard", icon: Trophy },
];

const bottomItems = [
  { label: "Profile", path: "/app/profile", icon: User },
  { label: "Settings", path: "/app/settings", icon: Settings },
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <motion.aside
        animate={{ width: collapsed ? 64 : 240 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          "fixed z-50 flex h-screen flex-col overflow-hidden border-r border-bg-border bg-bg-card transition-transform duration-300 md:sticky md:top-0 md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-bg-border",
            collapsed ? "justify-center px-2" : "gap-3 px-4"
          )}
        >
          <img
            src="/brand/PrepFlow-icon.png"
            alt=""
            className="h-10 w-10 shrink-0 rounded-md object-contain"
          />
          {!collapsed && <BrandWordmark className="text-lg font-semibold tracking-tight" />}
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-2 py-4">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  "group flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-colors duration-150",
                  isActive
                    ? "bg-primary/15 text-primary-light ring-1 ring-inset ring-primary/20"
                    : "text-text-muted hover:bg-bg-hover hover:text-text"
                )
              }
            >
              <item.icon size={16} className="shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-0.5 border-t border-bg-border px-2 py-3">
          {bottomItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  "flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-primary/15 text-primary-light ring-1 ring-inset ring-primary/20"
                    : "text-text-muted hover:bg-bg-hover hover:text-text"
                )
              }
            >
              <item.icon size={16} className="shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="hidden min-h-10 w-full items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium text-text-muted transition-colors hover:bg-bg-hover hover:text-text md:flex"
          >
            {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </motion.aside>
    </>
  );
}
