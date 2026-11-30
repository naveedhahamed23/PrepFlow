import { Link } from "react-router-dom";
import { Zap } from "lucide-react";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/#features" },
      { label: "Pricing", href: "/#pricing" },
      { label: "Workspaces", href: "/#workspaces" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Workspaces",
    links: [
      { label: "DSA tracker", href: "/app/dsa" },
      { label: "Aptitude", href: "/app/aptitude" },
      { label: "Resume builder", href: "/app/resume" },
      { label: "Mock interviews", href: "/app/interview" },
    ],
  },
  {
    title: "More workspaces",
    links: [
      { label: "AI assistant", href: "/app/assistant" },
      { label: "Study planner", href: "/app/planner" },
      { label: "Analytics", href: "/app/analytics" },
      { label: "Leaderboard", href: "/app/leaderboard" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-bg-border bg-bg-card/30">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent">
                <Zap size={16} className="text-white" />
              </div>
              <span className="text-lg font-bold text-text">PrepFlow</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm text-text-muted">
              The AI-powered placement prep platform that turns scattered revision into a clear daily plan.
            </p>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold text-text">{col.title}</h4>
              <ul className="mt-4 space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-sm text-text-muted transition-colors hover:text-text"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-bg-border pt-8 sm:flex-row">
          <p className="text-xs text-text-muted">© 2026 PrepFlow. Built for students who ship.</p>
          <p className="text-xs text-text-muted">Made with care, one revision streak at a time.</p>
        </div>
      </div>
    </footer>
  );
}
