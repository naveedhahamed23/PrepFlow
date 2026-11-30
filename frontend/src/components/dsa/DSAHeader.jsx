import { Bookmark, Building2, Layers, LayoutGrid, LibraryBig, Plus, RotateCcw } from "lucide-react";
import Button from "../ui/Button";
import { cn } from "../../utils/cn";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "catalog", label: "Catalog", icon: LibraryBig },
  { id: "topics", label: "Topics", icon: Layers },
  { id: "companies", label: "Companies", icon: Building2 },
  { id: "revision", label: "Revision", icon: RotateCcw },
  { id: "bookmarks", label: "Bookmarks", icon: Bookmark },
];

export default function DSAHeader({ activeTab, setActiveTab, onOpenAddModal }) {
  return (
    <header className="mb-6 space-y-5">
      <div className="pf-page-header">
        <div>
          <p className="pf-eyebrow">Learning workspace / Problem solving</p>
          <h1 className="pf-page-title">DSA tracker</h1>
          <p className="pf-page-lead">Track solved problems, topics to revisit, and your practice library.</p>
        </div>
        <Button onClick={onOpenAddModal} icon={Plus}>Add a problem</Button>
      </div>

      <nav aria-label="DSA tracker sections" className="flex min-w-0 gap-1 overflow-x-auto border-b border-bg-border">
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors",
                isActive ? "border-primary-light text-primary-light" : "border-transparent text-text-muted hover:text-text"
              )}
            >
              <Icon size={15} aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
