export const DEFAULT_RESUME_SECTIONS = [
  { id: "summary", type: "summary", heading: "Professional Summary", contentKey: "summary", custom: false, hidden: false },
  { id: "experience", type: "experience", heading: "Experience", contentKey: "experience", custom: false, hidden: false },
  { id: "education", type: "education", heading: "Education", contentKey: "education", custom: false, hidden: false },
  { id: "skills", type: "skills", heading: "Skills", contentKey: "skills", custom: false, hidden: false },
  { id: "projects", type: "projects", heading: "Projects", contentKey: "projects", custom: false, hidden: false },
  { id: "certifications", type: "certifications", heading: "Certifications", contentKey: "certifications", custom: false, hidden: false },
  { id: "achievements", type: "achievements", heading: "Achievements", contentKey: "achievements", custom: false, hidden: false },
  { id: "unrecognizedContent", type: "unrecognizedContent", heading: "Other extracted content", contentKey: "unrecognizedContent", custom: false, hidden: false },
];

function withOrder(sections) {
  return sections.map((section, order) => ({ ...section, order }));
}

export function normalizeSectionLayout(layout) {
  const saved = Array.isArray(layout) ? layout : [];
  const defaultById = new Map(DEFAULT_RESUME_SECTIONS.map((section) => [section.id, section]));
  const seen = new Set();
  const sections = [];

  saved.forEach((section, index) => {
    if (!section || typeof section.id !== "string" || seen.has(section.id)) return;
    const builtIn = defaultById.get(section.id);
    if (builtIn) {
      sections.push({
        ...builtIn,
        heading: typeof section.heading === "string" && section.heading.trim()
          ? section.heading.trim()
          : builtIn.heading,
        hidden: section.hidden === true,
        order: Number.isFinite(section.order) ? section.order : index,
      });
      seen.add(section.id);
      return;
    }

    if (section.custom === true && section.type === "custom" && section.heading?.trim()) {
      sections.push({
        id: section.id,
        type: "custom",
        heading: section.heading.trim(),
        content: Array.isArray(section.content)
          ? section.content.filter((item) => typeof item === "string")
          : [],
        custom: true,
        hidden: section.hidden === true,
        order: Number.isFinite(section.order) ? section.order : index,
      });
      seen.add(section.id);
    }
  });

  DEFAULT_RESUME_SECTIONS.forEach((section) => {
    if (!seen.has(section.id)) sections.push({ ...section, order: sections.length });
  });
  sections.sort((left, right) => left.order - right.order);
  return withOrder(sections);
}

export function moveSection(layout, sourceId, targetId) {
  const sections = normalizeSectionLayout(layout);
  const sourceIndex = sections.findIndex((section) => section.id === sourceId);
  const targetIndex = sections.findIndex((section) => section.id === targetId);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return sections;
  const [moved] = sections.splice(sourceIndex, 1);
  sections.splice(targetIndex, 0, moved);
  return withOrder(sections);
}

export function moveSectionBy(layout, sectionId, offset) {
  const sections = normalizeSectionLayout(layout);
  const index = sections.findIndex((section) => section.id === sectionId);
  const target = Math.max(0, Math.min(sections.length - 1, index + offset));
  if (index < 0 || target === index) return sections;
  const [moved] = sections.splice(index, 1);
  sections.splice(target, 0, moved);
  return withOrder(sections);
}

export function renameSection(layout, sectionId, heading) {
  const value = typeof heading === "string" ? heading.trim() : "";
  if (!value) return normalizeSectionLayout(layout);
  return withOrder(normalizeSectionLayout(layout).map((section) =>
    section.id === sectionId ? { ...section, heading: value } : section
  ));
}

export function setSectionHidden(layout, sectionId, hidden) {
  return withOrder(normalizeSectionLayout(layout).map((section) =>
    section.id === sectionId ? { ...section, hidden: Boolean(hidden) } : section
  ));
}

export function addCustomSection(layout, heading, content = []) {
  const value = typeof heading === "string" ? heading.trim() : "";
  if (!value) return normalizeSectionLayout(layout);
  const current = normalizeSectionLayout(layout);
  const randomId = globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  current.push({
    id: `custom-${randomId}`,
    type: "custom",
    heading: value,
    content: Array.isArray(content) ? content.filter((item) => typeof item === "string") : [],
    custom: true,
    hidden: false,
    order: current.length,
  });
  return withOrder(current);
}

export function updateCustomSection(layout, sectionId, updates) {
  return withOrder(normalizeSectionLayout(layout).map((section) => {
    if (section.id !== sectionId || !section.custom) return section;
    return {
      ...section,
      heading: typeof updates.heading === "string" && updates.heading.trim()
        ? updates.heading.trim()
        : section.heading,
      content: Array.isArray(updates.content)
        ? updates.content.filter((item) => typeof item === "string")
        : section.content,
    };
  }));
}

export function deleteCustomSection(layout, sectionId) {
  return withOrder(normalizeSectionLayout(layout).filter((section) =>
    section.id !== sectionId || !section.custom
  ));
}
