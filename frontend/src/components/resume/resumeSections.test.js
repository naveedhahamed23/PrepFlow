import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_RESUME_SECTIONS,
  addCustomSection,
  deleteCustomSection,
  moveSection,
  moveSectionBy,
  normalizeSectionLayout,
  renameSection,
  setSectionHidden,
  updateCustomSection,
} from "./resumeSections.js";

test("legacy resumes receive the default section order and preserve renamed defaults", () => {
  const defaults = normalizeSectionLayout();
  assert.deepEqual(defaults.map((section) => section.id), DEFAULT_RESUME_SECTIONS.map((section) => section.id));
  assert.deepEqual(defaults.map((section) => section.order), defaults.map((_, index) => index));
  assert.ok(defaults.every((section) => section.hidden === false));

  const customized = normalizeSectionLayout([
    { id: "skills", heading: "Technical Expertise", order: 0 },
    { id: "summary", heading: "About Me", order: 1 },
  ]);
  assert.equal(customized[0].heading, "Technical Expertise");
  assert.equal(customized[0].id, "skills");
  assert.equal(customized[0].type, "skills");
  assert.equal(customized[0].hidden, false);
  assert.ok(customized.some((section) => section.id === "experience"));
});

test("sections can be reordered by drag target and keyboard offset", () => {
  const initial = normalizeSectionLayout();
  const dragged = moveSection(initial, "education", "summary");
  assert.deepEqual(dragged.slice(0, 3).map((section) => section.id), ["education", "summary", "experience"]);
  const keyboardMoved = moveSectionBy(dragged, "experience", -1);
  assert.deepEqual(keyboardMoved.slice(0, 3).map((section) => section.id), ["education", "experience", "summary"]);
  assert.deepEqual(keyboardMoved.map((section) => section.order), keyboardMoved.map((_, index) => index));
});

test("built-in headings rename without changing identifiers and custom sections support CRUD", () => {
  let sections = renameSection(normalizeSectionLayout(), "experience", "Work History");
  assert.equal(sections.find((section) => section.id === "experience").heading, "Work History");

  sections = addCustomSection(sections, "Publications", ["Paper one", "Paper two"]);
  const custom = sections.find((section) => section.custom);
  assert.equal(custom.type, "custom");
  assert.equal(custom.heading, "Publications");
  assert.deepEqual(custom.content, ["Paper one", "Paper two"]);

  sections = updateCustomSection(sections, custom.id, {
    heading: "Research",
    content: ["Research summary"],
  });
  assert.equal(sections.find((section) => section.id === custom.id).heading, "Research");
  assert.deepEqual(sections.find((section) => section.id === custom.id).content, ["Research summary"]);
  assert.ok(sections.some((section) => section.id === "experience"));

  sections = deleteCustomSection(sections, custom.id);
  assert.ok(!sections.some((section) => section.id === custom.id));
  assert.ok(sections.some((section) => section.id === "experience"));
});

test("section visibility is preserved independently from its content", () => {
  const sections = setSectionHidden(normalizeSectionLayout(), "summary", true);
  assert.equal(sections.find((section) => section.id === "summary").hidden, true);
  assert.equal(sections.find((section) => section.id === "experience").hidden, false);
});
