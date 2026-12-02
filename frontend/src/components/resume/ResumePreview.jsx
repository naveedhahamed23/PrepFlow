import { Fragment } from "react";
import { Download, Mail, MapPin, Phone } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { normalizeSectionLayout } from "./resumeSections";

const templates = {
  modern: {
    header: "border-l-4 border-blue-600 bg-slate-50 px-5 py-4",
    heading: "border-b border-blue-200 text-blue-800",
    title: "text-left",
    font: "font-sans",
  },
  minimal: {
    header: "border-b border-slate-300 pb-4 text-center",
    heading: "border-b border-slate-300 text-slate-800",
    title: "text-center",
    font: "font-sans",
  },
  professional: {
    header: "bg-slate-900 px-5 py-4 text-white",
    heading: "border-b border-slate-300 text-slate-900",
    title: "text-left",
    font: "font-sans",
  },
  creative: {
    header: "border-b-4 border-blue-500 bg-blue-50 px-5 py-4",
    heading: "border-b-2 border-blue-500 text-blue-700",
    title: "text-left",
    font: "font-sans",
  },
  tech: {
    header: "border-l-4 border-cyan-600 bg-slate-100 px-5 py-4",
    heading: "border-b border-cyan-600 text-slate-900",
    title: "text-left",
    font: "font-mono",
  },
  elegant: {
    header: "border-b border-amber-700/40 pb-4 text-center",
    heading: "border-b border-amber-700/40 text-amber-900",
    title: "text-center",
    font: "font-serif",
  },
};

function value(object, key) {
  return typeof object?.[key] === "string" ? object[key].trim() : "";
}

function Section({ title, styles, children }) {
  return (
    <section className="mb-5 break-inside-avoid">
      <h2 className={`mb-2 border-b pb-1 text-[11px] font-bold uppercase tracking-wider ${styles.heading}`}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Bullets({ items }) {
  const bullets = (items || []).filter((item) => typeof item === "string" && item.trim());
  if (!bullets.length) return null;
  return (
    <ul className="mt-1 list-disc space-y-1 pl-4 text-[12px] leading-relaxed text-slate-700">
      {bullets.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
    </ul>
  );
}

function renderResumeSection(section, data, styles, template) {
  const { heading, type } = section;
  const entries = Array.isArray(data[type]) ? data[type] : [];
  if (type === "summary") {
    return value(data, "summary") ? (
      <Section title={heading} styles={styles}>
        <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-slate-700">{data.summary}</p>
      </Section>
    ) : null;
  }
  if (type === "experience" && entries.length) {
    return (
      <Section title={heading} styles={styles}>
        <div className="space-y-3">
          {entries.map((item, index) => (
            <div key={`${index}-${item.title || "experience"}`} className="break-inside-avoid">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h3 className="font-bold text-slate-900">{item.title}</h3>
                <span className="text-[11px] text-slate-500">{item.period}</span>
              </div>
              <p className="text-[12px] text-slate-700">{[item.company, item.location].filter(Boolean).join(" · ")}</p>
              <Bullets items={item.bullets} />
            </div>
          ))}
        </div>
      </Section>
    );
  }
  if (type === "education" && entries.length) {
    return (
      <Section title={heading} styles={styles}>
        <div className="space-y-2">
          {entries.map((item, index) => (
            <div key={`${index}-${item.degree || "education"}`} className="flex flex-wrap justify-between gap-x-3">
              <div>
                <h3 className="font-bold text-slate-900">{item.degree}</h3>
                <p className="text-[12px] text-slate-700">{item.institution}{item.score ? ` · ${item.score}` : ""}</p>
              </div>
              <span className="text-[11px] text-slate-500">{item.period}</span>
            </div>
          ))}
        </div>
      </Section>
    );
  }
  if (type === "skills" && entries.length) {
    const skills = entries.map((skill) => typeof skill === "string" ? skill : skill.name).filter(Boolean);
    return skills.length ? (
      <Section title={heading} styles={styles}>
        <div className="flex flex-wrap gap-1.5">
          {skills.map((skill, index) => (
            <span key={`${index}-${skill}`} className={`rounded-full border px-2 py-0.5 text-[11px] ${template === "minimal" ? "border-slate-300 text-slate-700" : "border-slate-200 bg-slate-100 text-slate-700"}`}>
              {skill}
            </span>
          ))}
        </div>
      </Section>
    ) : null;
  }
  if (type === "projects" && entries.length) {
    return (
      <Section title={heading} styles={styles}>
        <div className="space-y-3">
          {entries.map((item, index) => (
            <div key={`${index}-${item.title || "project"}`} className="break-inside-avoid">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h3 className="font-bold text-slate-900">{item.title}</h3>
                <span className="text-[11px] text-slate-500">{item.period}</span>
              </div>
              {item.description && <p className="text-[12px] text-slate-700">{item.description}</p>}
              {Array.isArray(item.technologies) && item.technologies.length > 0 && <p className="text-[11px] text-slate-500">{item.technologies.join(", ")}</p>}
              {item.link && <p className="break-all text-[11px] text-blue-700">{item.link}</p>}
              <Bullets items={item.bullets} />
            </div>
          ))}
        </div>
      </Section>
    );
  }
  if ((type === "certifications" || type === "achievements") && entries.length) {
    return <Section title={heading} styles={styles}><Bullets items={entries} /></Section>;
  }
  if (type === "unrecognizedContent" && entries.length) {
    return (
      <Section title={heading} styles={styles}>
        <Bullets items={entries} />
      </Section>
    );
  }
  if (type === "custom" && section.content?.some((item) => item.trim())) {
    return <Section title={heading} styles={styles}><Bullets items={section.content} /></Section>;
  }
  return null;
}

export function ResumePreview({ data, hasResume, template = "modern", onDownload, downloading = false }) {
  if (!hasResume || !data) {
    return (
      <div className="w-full">
        <h2 className="mb-2 text-lg font-bold text-text">Live preview</h2>
        <Card className="flex aspect-[1/1.2] flex-col items-center justify-center border-2 border-dashed border-bg-border/60 bg-bg-card/30 p-8 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Download size={25} />
          </div>
          <h3 className="mb-2 font-medium text-text">Your resume preview will appear here</h3>
          <p className="text-sm text-text-muted">Upload a PDF or start a new resume to begin.</p>
        </Card>
      </div>
    );
  }

  const selectedStyle = templates[template] || templates.modern;
  const info = data.personalInfo || {};
  const isDarkHeader = template === "professional";

  return (
    <div className="flex min-w-0 flex-col">
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <div>
          <h2 className="text-lg font-bold text-text">Live preview</h2>
          <p className="text-xs capitalize text-text-muted">{template} template</p>
        </div>
        <Button size="sm" icon={Download} loading={downloading} onClick={onDownload} disabled={!onDownload}>
          Download PDF
        </Button>
      </div>

      <article className={`min-h-[700px] overflow-hidden rounded-xl border border-bg-border/70 bg-white shadow-xl ${selectedStyle.font}`}>
        <div className={`m-7 mb-5 ${selectedStyle.header}`}>
          {value(info, "name") && (
            <h1 className={`text-2xl font-bold ${selectedStyle.title} ${isDarkHeader ? "text-white" : "text-slate-900"}`}>
              {info.name}
            </h1>
          )}
          {value(info, "title") && (
            <p className={`mt-1 text-sm ${selectedStyle.title} ${isDarkHeader ? "text-slate-200" : "text-slate-600"}`}>
              {info.title}
            </p>
          )}
          <div className={`mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] ${selectedStyle.title} ${isDarkHeader ? "text-slate-200" : "text-slate-600"}`}>
            {value(info, "email") && <span className="inline-flex items-center gap-1"><Mail size={11} />{info.email}</span>}
            {value(info, "phone") && <span className="inline-flex items-center gap-1"><Phone size={11} />{info.phone}</span>}
            {value(info, "location") && <span className="inline-flex items-center gap-1"><MapPin size={11} />{info.location}</span>}
            {value(info, "linkedin") && <span>{info.linkedin}</span>}
            {value(info, "github") && <span>{info.github}</span>}
            {value(info, "website") && <span>{info.website}</span>}
          </div>
        </div>

        <div className="px-7 pb-7 text-[13px] leading-relaxed text-slate-900">
          {normalizeSectionLayout(data.sectionLayout).map((section) => (
            <Fragment key={section.id}>
              {!section.hidden && renderResumeSection(section, data, selectedStyle, template)}
            </Fragment>
          ))}
        </div>
      </article>
    </div>
  );
}
