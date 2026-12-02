import { useState } from "react";
import {
  Award,
  Briefcase,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  GripVertical,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  User,
  Wrench,
  X,
} from "lucide-react";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Button from "../ui/Button";
import {
  addCustomSection,
  deleteCustomSection,
  moveSection,
  moveSectionBy,
  normalizeSectionLayout,
  renameSection,
  setSectionHidden,
  updateCustomSection,
} from "./resumeSections";

const sectionIcons = {
  summary: FileText,
  experience: Briefcase,
  education: GraduationCap,
  skills: Wrench,
  projects: Wrench,
  certifications: Award,
  achievements: Award,
  unrecognizedContent: FileText,
  custom: FileText,
};

function Accordion({
  title,
  icon: Icon,
  children,
  defaultOpen = false,
  section,
  sectionIndex,
  sectionCount,
  onMove,
  onDropSection,
  onRename,
  onDelete,
  onVisibilityChange,
  draggingSectionId,
  onDragBegin,
  onDragEnd,
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftHeading, setDraftHeading] = useState(title);
  const isSection = Boolean(section);

  const handleRename = (event) => {
    event.preventDefault();
    const heading = draftHeading.trim();
    if (!heading) return;
    onRename(section.id, heading);
    setIsRenaming(false);
  };

  return (
    <Card
      className={`mb-4 overflow-hidden p-0 ${draggingSectionId === section?.id ? "opacity-60" : ""}`}
      onDragOver={isSection ? (event) => event.preventDefault() : undefined}
      onDrop={isSection ? (event) => {
        event.preventDefault();
        const sourceId = event.dataTransfer.getData("text/plain");
        if (sourceId) onDropSection(sourceId, section.id);
      } : undefined}
    >
      <div className="flex items-center gap-2 bg-bg-card p-3 sm:p-4">
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 text-left transition-colors hover:bg-bg-hover"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon size={16} />
          </span>
          <span className="truncate font-semibold text-text">{title}</span>
          {isOpen
            ? <ChevronDown size={18} className="ml-auto shrink-0 text-text-muted" />
            : <ChevronRight size={18} className="ml-auto shrink-0 text-text-muted" />}
        </button>
        {isSection && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label={`${section.hidden ? "Show" : "Hide"} ${title} in resume`}
              title={section.hidden ? "Show section in resume" : "Hide section in resume"}
              onClick={() => onVisibilityChange(section.id, !section.hidden)}
              className="flex h-9 w-9 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-hover hover:text-primary-light"
            >
              {section.hidden ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
            <button
              type="button"
              draggable
              aria-label={`Reorder ${title}. Use the up and down arrow keys to move this section.`}
              aria-keyshortcuts="ArrowUp ArrowDown"
              title="Drag to reorder, or focus and use the arrow keys"
              onDragStart={(event) => {
                event.dataTransfer.setData("text/plain", section.id);
                event.dataTransfer.effectAllowed = "move";
                onDragBegin(section.id);
              }}
              onDragEnd={onDragEnd}
              onKeyDown={(event) => {
                if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                event.preventDefault();
                onMove(section.id, event.key === "ArrowUp" ? -1 : 1);
              }}
              className="flex h-9 w-9 cursor-grab items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-hover hover:text-text active:cursor-grabbing"
            >
              <GripVertical size={17} />
            </button>
            <button
              type="button"
              aria-label={`Rename ${title}`}
              title="Rename section"
              onClick={() => {
                setDraftHeading(title);
                setIsRenaming((value) => !value);
                setIsOpen(true);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-hover hover:text-primary-light"
            >
              <Pencil size={15} />
            </button>
            {section.custom && (
              <button
                type="button"
                aria-label={`Delete ${title}`}
                title="Delete custom section"
                onClick={() => onDelete(section.id)}
                className="flex h-9 w-9 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-danger/10 hover:text-danger"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        )}
      </div>
      {isRenaming && (
        <form onSubmit={handleRename} className="flex items-end gap-2 border-t border-bg-border/60 px-4 py-3">
          <Input
            label={`Section heading`}
            value={draftHeading}
            maxLength={80}
            autoFocus
            onChange={(event) => setDraftHeading(event.target.value)}
          />
          <button
            type="submit"
            aria-label="Save section heading"
            className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-emerald-400 hover:bg-emerald-500/10"
          >
            <Check size={17} />
          </button>
          <button
            type="button"
            aria-label="Cancel section rename"
            onClick={() => setIsRenaming(false)}
            className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-bg-hover"
          >
            <X size={17} />
          </button>
        </form>
      )}
      {isOpen && <div className="space-y-4 border-t border-bg-border/60 p-4">{children}</div>}
      {isSection && sectionIndex >= 0 && sectionCount > 0 && (
        <span className="sr-only" aria-live="polite">
          {title}, section {sectionIndex + 1} of {sectionCount}
        </span>
      )}
    </Card>
  );
}

function EntryCard({ title, onRemove, children }) {
  return (
    <div className="relative rounded-lg border border-bg-border/70 bg-bg-card/40 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-text">{title}</h3>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${title}`}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-rose-400 transition-colors hover:bg-rose-500/10"
        >
          <Trash2 size={16} />
        </button>
      </div>
      {children}
    </div>
  );
}

function TextList({ label, items = [], onChange, placeholder }) {
  const [newValue, setNewValue] = useState("");
  const updateItem = (index, value) => onChange(items.map((item, i) => (i === index ? value : item)));
  const addItem = () => {
    const value = newValue.trim();
    if (!value) return;
    onChange([...items, value]);
    setNewValue("");
  };
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-text-muted">{label}</p>
      {items.map((item, index) => (
        <div key={`${index}-${item}`} className="flex items-center gap-2">
          <Input
            label={`${label} ${index + 1}`}
            value={typeof item === "string" ? item : item.name || ""}
            onChange={(event) => updateItem(index, event.target.value)}
          />
          <button
            type="button"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
            aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
            className="mt-6 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-rose-400 hover:bg-rose-500/10"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <div className="flex items-end gap-2">
        <Input
          label={`Add ${label.toLowerCase()}`}
          value={newValue}
          onChange={(event) => setNewValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addItem();
            }
          }}
          placeholder={placeholder}
        />
        <Button type="button" variant="secondary" size="sm" icon={Plus} onClick={addItem}>
          Add
        </Button>
      </div>
    </div>
  );
}

export function ResumeEditor({ data, onChange, onRewriteSummary, rewritingSummary = false }) {
  const personalInfo = data.personalInfo || {};
  const sectionLayout = normalizeSectionLayout(data.sectionLayout);
  const [draggingSectionId, setDraggingSectionId] = useState(null);
  const [addingCustom, setAddingCustom] = useState(false);
  const [customHeading, setCustomHeading] = useState("");
  const [customContent, setCustomContent] = useState("");

  const updateSection = (section, field, value) =>
    onChange({ ...data, [section]: { ...data[section], [field]: value } });
  const updateEntry = (section, index, field, value) => {
    const items = [...(data[section] || [])];
    items[index] = { ...items[index], [field]: value };
    onChange({ ...data, [section]: items });
  };
  const addEntry = (section, item) => onChange({ ...data, [section]: [...(data[section] || []), item] });
  const removeEntry = (section, index) =>
    onChange({ ...data, [section]: (data[section] || []).filter((_, i) => i !== index) });
  const updateList = (section, index, field, text) =>
    updateEntry(section, index, field, text.split("\n"));
  const commitLayout = (nextLayout) => onChange({ ...data, sectionLayout: normalizeSectionLayout(nextLayout) });
  const reorder = (sourceId, targetId) => commitLayout(moveSection(sectionLayout, sourceId, targetId));
  const moveByKeyboard = (sectionId, offset) => commitLayout(moveSectionBy(sectionLayout, sectionId, offset));
  const rename = (sectionId, heading) => commitLayout(renameSection(sectionLayout, sectionId, heading));
  const updateCustom = (section, updates) =>
    commitLayout(updateCustomSection(sectionLayout, section.id, updates));

  const sectionContents = {
    summary: (
      <>
        <label className="block text-sm font-medium text-text-muted" htmlFor="resume-summary">Summary</label>
        <textarea
          id="resume-summary"
          rows={5}
          className="w-full resize-y rounded-lg border border-bg-border bg-bg-card/50 p-3 text-sm leading-6 text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/50"
          placeholder="Describe your experience, strengths, and the work you want to do."
          value={data.summary || ""}
          onChange={(event) => onChange({ ...data, summary: event.target.value })}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-text-muted">AI suggestions use the configured PrepFlow AI service and may need your review.</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={Sparkles}
            loading={rewritingSummary}
            disabled={!data.summary?.trim()}
            onClick={onRewriteSummary}
          >
            Rewrite with AI
          </Button>
        </div>
      </>
    ),
    education: (
      <>
        {(data.education || []).map((edu, index) => (
          <EntryCard key={index} title={`Education ${index + 1}`} onRemove={() => removeEntry("education", index)}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Degree or field" value={edu.degree || ""} onChange={(event) => updateEntry("education", index, "degree", event.target.value)} />
              <Input label="Institution" value={edu.institution || ""} onChange={(event) => updateEntry("education", index, "institution", event.target.value)} />
              <Input label="Dates" value={edu.period || ""} onChange={(event) => updateEntry("education", index, "period", event.target.value)} />
              <Input label="Grade or score" value={edu.score || ""} onChange={(event) => updateEntry("education", index, "score", event.target.value)} />
            </div>
          </EntryCard>
        ))}
        <Button type="button" variant="secondary" size="sm" icon={Plus} className="w-full" onClick={() => addEntry("education", { degree: "", institution: "", period: "", score: "" })}>
          Add education
        </Button>
      </>
    ),
    experience: (
      <>
        {(data.experience || []).map((experience, index) => (
          <EntryCard key={index} title={`Experience ${index + 1}`} onRemove={() => removeEntry("experience", index)}>
            <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Job title" value={experience.title || ""} onChange={(event) => updateEntry("experience", index, "title", event.target.value)} />
              <Input label="Company" value={experience.company || ""} onChange={(event) => updateEntry("experience", index, "company", event.target.value)} />
              <Input label="Dates" value={experience.period || ""} onChange={(event) => updateEntry("experience", index, "period", event.target.value)} />
              <Input label="Location" value={experience.location || ""} onChange={(event) => updateEntry("experience", index, "location", event.target.value)} />
            </div>
            <label className="mb-1.5 block text-sm font-medium text-text-muted" htmlFor={`experience-${index}-bullets`}>Impact and responsibilities, one bullet per line</label>
            <textarea
              id={`experience-${index}-bullets`}
              rows={4}
              className="w-full resize-y rounded-lg border border-bg-border bg-bg-card/50 p-3 text-sm leading-6 text-text focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/50"
              value={(experience.bullets || []).join("\n")}
              onChange={(event) => updateList("experience", index, "bullets", event.target.value)}
            />
          </EntryCard>
        ))}
        <Button type="button" variant="secondary" size="sm" icon={Plus} className="w-full" onClick={() => addEntry("experience", { title: "", company: "", period: "", location: "", bullets: [] })}>
          Add experience
        </Button>
      </>
    ),
    skills: (
      <TextList
        label="Skills"
        items={data.skills || []}
        onChange={(skills) => onChange({ ...data, skills })}
        placeholder="e.g. Java, React, SQL"
      />
    ),
    projects: (
      <>
        {(data.projects || []).map((project, index) => (
          <EntryCard key={index} title={`Project ${index + 1}`} onRemove={() => removeEntry("projects", index)}>
            <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Project name" value={project.title || ""} onChange={(event) => updateEntry("projects", index, "title", event.target.value)} />
              <Input label="Dates" value={project.period || ""} onChange={(event) => updateEntry("projects", index, "period", event.target.value)} />
              <Input label="Technologies (comma separated)" value={(project.technologies || []).join(", ")} onChange={(event) => updateEntry("projects", index, "technologies", event.target.value.split(",").map((item) => item.trim()).filter(Boolean))} />
              <Input label="Project link" value={project.link || ""} onChange={(event) => updateEntry("projects", index, "link", event.target.value)} />
            </div>
            <label className="mb-1.5 block text-sm font-medium text-text-muted" htmlFor={`project-${index}-description`}>Description</label>
            <textarea
              id={`project-${index}-description`}
              rows={3}
              className="mb-4 w-full resize-y rounded-lg border border-bg-border bg-bg-card/50 p-3 text-sm leading-6 text-text focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/50"
              value={project.description || ""}
              onChange={(event) => updateEntry("projects", index, "description", event.target.value)}
            />
            <label className="mb-1.5 block text-sm font-medium text-text-muted" htmlFor={`project-${index}-bullets`}>Highlights, one per line</label>
            <textarea
              id={`project-${index}-bullets`}
              rows={3}
              className="w-full resize-y rounded-lg border border-bg-border bg-bg-card/50 p-3 text-sm leading-6 text-text focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/50"
              value={(project.bullets || []).join("\n")}
              onChange={(event) => updateList("projects", index, "bullets", event.target.value)}
            />
          </EntryCard>
        ))}
        <Button type="button" variant="secondary" size="sm" icon={Plus} className="w-full" onClick={() => addEntry("projects", { title: "", period: "", description: "", technologies: [], link: "", bullets: [] })}>
          Add project
        </Button>
      </>
    ),
    certifications: (
      <TextList
        label="Certifications"
        items={data.certifications || []}
        onChange={(certifications) => onChange({ ...data, certifications })}
        placeholder="Certification or issuing organization"
      />
    ),
    achievements: (
      <TextList
        label="Achievements"
        items={data.achievements || []}
        onChange={(achievements) => onChange({ ...data, achievements })}
        placeholder="Award, milestone, or measurable outcome"
      />
    ),
    unrecognizedContent: (
      <>
        <label className="block text-sm font-medium text-text-muted" htmlFor="resume-unrecognized-content">
          Content preserved for manual review
        </label>
        <textarea
          id="resume-unrecognized-content"
          rows={5}
          className="w-full resize-y rounded-lg border border-bg-border bg-bg-card/50 p-3 text-sm leading-6 text-text focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/50"
          value={(data.unrecognizedContent || []).join("\n")}
          onChange={(event) => onChange({
            ...data,
            unrecognizedContent: event.target.value.split("\n"),
          })}
        />
      </>
    ),
  };

  const submitCustomSection = (event) => {
    event.preventDefault();
    const heading = customHeading.trim();
    if (!heading) return;
    commitLayout(addCustomSection(
      sectionLayout,
      heading,
      customContent.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    ));
    setCustomHeading("");
    setCustomContent("");
    setAddingCustom(false);
  };

  return (
    <div className="space-y-4">
      <Accordion title="Personal information" icon={User} defaultOpen>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Full name" value={personalInfo.name || ""} onChange={(event) => updateSection("personalInfo", "name", event.target.value)} />
          <Input label="Professional title" value={personalInfo.title || ""} onChange={(event) => updateSection("personalInfo", "title", event.target.value)} />
          <Input label="Email" type="email" value={personalInfo.email || ""} onChange={(event) => updateSection("personalInfo", "email", event.target.value)} />
          <Input label="Phone" type="tel" value={personalInfo.phone || ""} onChange={(event) => updateSection("personalInfo", "phone", event.target.value)} />
          <Input label="Location" value={personalInfo.location || ""} onChange={(event) => updateSection("personalInfo", "location", event.target.value)} />
          <Input label="LinkedIn" value={personalInfo.linkedin || ""} onChange={(event) => updateSection("personalInfo", "linkedin", event.target.value)} />
          <Input label="GitHub" value={personalInfo.github || ""} onChange={(event) => updateSection("personalInfo", "github", event.target.value)} />
          <Input label="Website or portfolio" value={personalInfo.website || ""} onChange={(event) => updateSection("personalInfo", "website", event.target.value)} />
        </div>
      </Accordion>

      <p className="px-1 text-xs text-text-muted">
        Drag a section handle to reorder it, or focus the handle and use the up/down arrow keys.
      </p>
      {sectionLayout.map((section, index) => {
        const Icon = sectionIcons[section.type] || FileText;
        const content = section.custom ? (
          <>
            <label className="block text-sm font-medium text-text-muted" htmlFor={`${section.id}-content`}>
              Entries or bullet points, one per line
            </label>
            <textarea
              id={`${section.id}-content`}
              rows={5}
              className="w-full resize-y rounded-lg border border-bg-border bg-bg-card/50 p-3 text-sm leading-6 text-text focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/50"
              value={(section.content || []).join("\n")}
              onChange={(event) => updateCustom(section, {
                content: event.target.value.split(/\r?\n/),
              })}
            />
          </>
        ) : sectionContents[section.type];

        return (
          <Accordion
            key={section.id}
            title={section.heading}
            icon={Icon}
            defaultOpen={section.custom}
            section={section}
            sectionIndex={index}
            sectionCount={sectionLayout.length}
            onMove={moveByKeyboard}
            onDropSection={reorder}
            onRename={rename}
            onVisibilityChange={(sectionId, hidden) => commitLayout(setSectionHidden(sectionLayout, sectionId, hidden))}
            onDelete={(sectionId) => commitLayout(deleteCustomSection(sectionLayout, sectionId))}
            draggingSectionId={draggingSectionId}
            onDragBegin={setDraggingSectionId}
            onDragEnd={() => setDraggingSectionId(null)}
          >
            {content}
          </Accordion>
        );
      })}

      {addingCustom ? (
        <form onSubmit={submitCustomSection} className="space-y-4 rounded-xl border border-primary/30 bg-bg-card p-4">
          <Input
            label="Custom section heading"
            value={customHeading}
            maxLength={80}
            autoFocus
            onChange={(event) => setCustomHeading(event.target.value)}
            placeholder="e.g. Publications"
          />
          <label className="block text-sm font-medium text-text-muted" htmlFor="new-custom-section-content">
            Entries or bullet points, one per line
          </label>
          <textarea
            id="new-custom-section-content"
            rows={4}
            value={customContent}
            onChange={(event) => setCustomContent(event.target.value)}
            className="w-full resize-y rounded-lg border border-bg-border bg-bg-card-2 p-3 text-sm leading-6 text-text focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/50"
            placeholder={"First entry\nSecond entry"}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setAddingCustom(false)}>Cancel</Button>
            <Button type="submit" icon={Plus} disabled={!customHeading.trim()}>Add section</Button>
          </div>
        </form>
      ) : (
        <Button
          type="button"
          variant="secondary"
          icon={Plus}
          className="w-full"
          onClick={() => setAddingCustom(true)}
        >
          Add custom section
        </Button>
      )}
    </div>
  );
}
