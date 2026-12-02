import { useState } from "react";
import {
  Clock,
  Copy,
  Download,
  Edit3,
  FileText,
  MoreVertical,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Card from "../ui/Card";
import Button from "../ui/Button";
import Input from "../ui/Input";
import { cn } from "../../utils/cn";

const templateColors = {
  modern: "bg-blue-600",
  minimal: "bg-slate-500",
  professional: "bg-slate-900",
  creative: "bg-sky-600",
  tech: "bg-cyan-700",
  elegant: "bg-amber-700",
};

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function ResumeCard({ resume, onEdit, onDelete, onDuplicate, onRename, onDownload, onDownloadOriginal }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(resume.name);

  const actions = [
    { icon: Edit3, label: "Open for editing", action: () => onEdit(resume) },
    { icon: Download, label: "Download PDF", action: () => onDownload(resume) },
    ...(resume.originalFileName ? [{ icon: FileText, label: "Download original PDF", action: () => onDownloadOriginal(resume) }] : []),
    { icon: Copy, label: "Create a version", action: () => onDuplicate(resume) },
    { icon: FileText, label: "Rename", action: () => setRenaming(true) },
    { icon: Trash2, label: "Delete", action: () => onDelete(resume.id), danger: true },
  ];

  const saveRename = async (event) => {
    event.preventDefault();
    const updatedName = name.trim();
    if (!updatedName || updatedName === resume.name) {
      setRenaming(false);
      setName(resume.name);
      return;
    }
    try {
      await onRename(resume.id, updatedName);
      setRenaming(false);
    } catch {
      // Keep the edit form open so the user can correct the title or retry.
    }
  };

  return (
    <motion.div layout>
      <Card className="group relative overflow-visible transition-colors hover:border-primary/40">
        <div className={`mb-4 flex h-24 items-center justify-center overflow-hidden rounded-lg ${templateColors[resume.template] || templateColors.modern}`}>
          <div className="w-3/4 space-y-1.5 opacity-75" aria-hidden="true">
            <div className="mx-auto h-1.5 w-1/2 rounded-full bg-white/70" />
            <div className="h-1 rounded-full bg-white/50" />
            <div className="h-1 w-5/6 rounded-full bg-white/50" />
            <div className="h-1 w-3/4 rounded-full bg-white/35" />
          </div>
        </div>

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {renaming ? (
              <form onSubmit={saveRename} className="space-y-2">
                <Input label="Resume title" maxLength={160} value={name} onChange={(event) => setName(event.target.value)} autoFocus />
                <div className="flex gap-2">
                  <Button size="sm" type="submit" disabled={!name.trim()}>Save title</Button>
                  <Button size="sm" variant="secondary" type="button" onClick={() => { setName(resume.name); setRenaming(false); }}>Cancel</Button>
                </div>
              </form>
            ) : (
              <>
                <h3 className="mb-1 truncate text-sm font-semibold text-text" title={resume.name}>{resume.name}</h3>
                <span className="text-xs capitalize text-text-muted">{resume.template} template</span>
              </>
            )}
          </div>
          {!renaming && (
            <div className="relative shrink-0">
              <button
                type="button"
                aria-label={`Actions for ${resume.name}`}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-bg-border/70 bg-bg-card text-text-muted transition-colors hover:bg-bg-hover hover:text-text"
              >
                <MoreVertical size={16} />
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <>
                    <button type="button" aria-label="Close resume actions" className="fixed inset-0 z-10 cursor-default" onClick={() => setMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="absolute right-0 top-10 z-20 w-48 overflow-hidden rounded-lg border border-bg-border bg-bg-card shadow-xl"
                    >
                      {actions.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => { item.action(); setMenuOpen(false); }}
                          className={cn(
                            "flex min-h-10 w-full items-center gap-2 px-3 text-left text-sm transition-colors hover:bg-bg-hover",
                            item.danger ? "text-rose-400" : "text-text-muted hover:text-text"
                          )}
                        >
                          <item.icon size={14} />
                          {item.label}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {!renaming && (
          <>
            <div className="mt-4 space-y-2 border-t border-bg-border/60 pt-3 text-xs text-text-muted">
              <p className="flex items-center justify-between gap-2">
                <span>Created</span><time dateTime={resume.createdAt}>{formatDate(resume.createdAt)}</time>
              </p>
              <p className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1"><Clock size={12} />Modified</span>
                <time dateTime={resume.updatedAt}>{formatDate(resume.updatedAt)}</time>
              </p>
            </div>
            <Button className="mt-4 w-full" size="sm" icon={Edit3} variant="secondary" onClick={() => onEdit(resume)}>
              Open resume
            </Button>
          </>
        )}
      </Card>
    </motion.div>
  );
}

export function MyResumes({
  resumes = [],
  loading = false,
  onCreateNew,
  onEdit,
  onDelete,
  onDuplicate,
  onRename,
  onDownload,
  onDownloadOriginal,
}) {
  const [search, setSearch] = useState("");
  const filtered = resumes.filter((resume) => !search || resume.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-text">My resumes</h2>
          <p className="mt-1 text-sm text-text-muted">
            {loading ? "Loading your saved resumes…" : `${resumes.length} saved resume${resumes.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <Button icon={Plus} onClick={onCreateNew}>New resume</Button>
      </div>

      <div className="relative max-w-lg">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          type="search"
          aria-label="Search resumes"
          placeholder="Search saved resumes"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="min-h-11 w-full rounded-lg border border-bg-border bg-bg-card py-2 pl-10 pr-4 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/40"
        />
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-text-muted" role="status">Loading your resume library…</div>
      ) : filtered.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((resume) => (
            <ResumeCard
              key={resume.id}
              resume={resume}
              onEdit={onEdit}
              onDelete={onDelete}
              onDuplicate={onDuplicate}
              onRename={onRename}
              onDownload={onDownload}
              onDownloadOriginal={onDownloadOriginal}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-bg-border px-6 py-16 text-center">
          <FileText size={28} className="mb-3 text-text-muted" />
          <h3 className="font-semibold text-text">{search ? "No matching resumes" : "No saved resumes yet"}</h3>
          <p className="mt-1 text-sm text-text-muted">{search ? "Try another title." : "Create a resume or upload your existing PDF."}</p>
          {!search && <Button className="mt-4" icon={Plus} size="sm" onClick={onCreateNew}>Create resume</Button>}
        </div>
      )}
    </div>
  );
}
