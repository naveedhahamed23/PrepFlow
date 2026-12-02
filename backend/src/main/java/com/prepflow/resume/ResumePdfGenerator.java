package com.prepflow.resume;

import com.fasterxml.jackson.databind.JsonNode;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.graphics.color.PDColor;
import org.apache.pdfbox.pdmodel.graphics.color.PDDeviceRGB;
import org.springframework.stereotype.Component;

@Component
public class ResumePdfGenerator {
    private static final float LEFT = 54;
    private static final float RIGHT = 54;
    private static final float TOP = 54;
    private static final float BOTTOM = 48;
    private static final List<SectionConfig> DEFAULT_SECTIONS = List.of(
            new SectionConfig("summary", "summary", "Professional Summary", 0, false, false, null),
            new SectionConfig("experience", "experience", "Experience", 1, false, false, null),
            new SectionConfig("education", "education", "Education", 2, false, false, null),
            new SectionConfig("skills", "skills", "Skills", 3, false, false, null),
            new SectionConfig("projects", "projects", "Projects", 4, false, false, null),
            new SectionConfig("certifications", "certifications", "Certifications", 5, false, false, null),
            new SectionConfig("achievements", "achievements", "Achievements", 6, false, false, null),
            new SectionConfig("unrecognizedContent", "unrecognizedContent", "Other extracted content", 7, false, false, null)
    );

    public byte[] generate(JsonNode data, String template, String title) {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Layout layout = new Layout(document, template == null ? "modern" : template);
            JsonNode personal = data.path("personalInfo");
            String name = value(personal, "name");
            String role = value(personal, "title");
            List<String> contacts = new ArrayList<>();
            for (String field : List.of("email", "phone", "location", "linkedin", "github", "website")) {
                String value = value(personal, field);
                if (!value.isBlank()) contacts.add(value);
            }
            layout.header(name, role, String.join("  |  ", contacts));

            for (SectionConfig section : sectionLayout(data.path("sectionLayout"))) {
                if (section.hidden()) continue;
                JsonNode content = section.custom() ? section.content() : data.path(section.id());
                float height = sectionHeight(layout, section, data, content);
                if (height <= 0) continue;
                layout.ensureSection(height, sectionFirstContentHeight(layout, section, data, content));
                switch (section.type()) {
                    case "summary" -> section(layout, section.heading(), value(data, "summary"));
                    case "experience" -> sectionItems(layout, section.heading(), content, new String[]{"title", "company", "period"}, true);
                    case "education" -> sectionEducation(layout, section.heading(), content);
                    case "skills" -> sectionSkills(layout, section.heading(), content);
                    case "projects" -> sectionItems(layout, section.heading(), content, new String[]{"title", "period"}, true);
                    case "certifications", "achievements" -> sectionStrings(layout, section.heading(), content);
                    case "unrecognizedContent", "custom" -> sectionStrings(layout, section.heading(), content);
                    default -> { }
                }
            }
            layout.closeStream();
            document.save(output);
            return output.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Resume PDF could not be generated.", e);
        }
    }

    private void section(Layout layout, String heading, String content) throws IOException {
        if (!content.isBlank()) {
            layout.startSection(heading);
            layout.heading(heading);
            layout.paragraph(content, layout.bodyFont, 10.5f, layout.ink, 8);
            layout.endSection();
        }
    }

    private void sectionSkills(Layout layout, String heading, JsonNode skills) throws IOException {
        if (!skills.isArray() || skills.isEmpty()) return;
        List<String> values = new ArrayList<>();
        skills.forEach(item -> {
            String value = item.isTextual() ? item.asText() : item.path("name").asText("");
            if (!value.isBlank()) values.add(value);
        });
        if (values.isEmpty()) return;
        layout.startSection(heading);
        layout.heading(heading);
        layout.paragraph(String.join("  |  ", values), layout.bodyFont, 10, layout.ink, 8);
        layout.endSection();
    }

    private void sectionStrings(Layout layout, String heading, JsonNode values) throws IOException {
        if (!values.isArray() || values.isEmpty()) return;
        boolean hasContent = false;
        for (JsonNode item : values) {
            if (!item.asText("").isBlank()) {
                hasContent = true;
                break;
            }
        }
        if (!hasContent) return;
        layout.startSection(heading);
        layout.heading(heading);
        for (JsonNode item : values) {
            if (!item.asText("").isBlank()) {
                float height = layout.bulletHeight(item.asText());
                layout.ensureBlock(height);
                layout.bullet(item.asText());
            }
        }
        layout.space(6);
        layout.endSection();
    }

    private void sectionItems(Layout layout, String heading, JsonNode items, String[] fields, boolean bullets) throws IOException {
        if (!items.isArray() || items.isEmpty()) return;
        layout.startSection(heading);
        layout.heading(heading);
        for (JsonNode item : items) {
            layout.ensureBlock(itemHeight(layout, item, fields, bullets));
            String primary = value(item, fields[0]);
            String secondary = fields.length > 1 ? value(item, fields[1]) : "";
            String date = fields.length > 2 ? value(item, fields[2]) : "";
            String titleLine = primary + (secondary.isBlank() ? "" : " - " + secondary) +
                    (date.isBlank() ? "" : "  |  " + date);
            if (!titleLine.isBlank()) layout.paragraph(titleLine, layout.boldFont, 10.5f, layout.ink, 2);
            String location = value(item, "location");
            if (!location.isBlank()) layout.paragraph(location, layout.bodyFont, 9.5f, layout.muted, 2);
            if (fields.length > 3 && !value(item, fields[3]).isBlank()) layout.paragraph(value(item, fields[3]), layout.bodyFont, 9.5f, layout.muted, 2);
            String description = value(item, "description");
            if (!description.isBlank()) layout.paragraph(description, layout.bodyFont, 10, layout.ink, 2);
            String link = value(item, "link");
            if (!link.isBlank()) layout.paragraph(link, layout.bodyFont, 9.5f, layout.muted, 2);
            JsonNode technologies = item.path("technologies");
            if (technologies.isArray() && !technologies.isEmpty()) {
                List<String> names = new ArrayList<>();
                technologies.forEach(value -> names.add(value.asText()));
                layout.paragraph("Technologies: " + String.join(", ", names), layout.bodyFont, 9.5f, layout.muted, 2);
            }
            JsonNode list = item.path("bullets");
            if (bullets && list.isArray()) for (JsonNode point : list) if (!point.asText().isBlank()) layout.bullet(point.asText());
            layout.space(5);
        }
        layout.endSection();
    }

    private void sectionEducation(Layout layout, String heading, JsonNode entries) throws IOException {
        if (!entries.isArray() || entries.isEmpty()) return;
        layout.startSection(heading);
        layout.heading(heading);
        for (JsonNode entry : entries) {
            layout.ensureBlock(educationEntryHeight(layout, entry));
            String degree = value(entry, "degree");
            String institution = value(entry, "institution");
            String period = value(entry, "period");
            String score = value(entry, "score");
            layout.educationRow(degree, institution, period);
            if (!score.isBlank()) layout.paragraph(score, layout.bodyFont, 9.5f, layout.muted, 2);
            layout.space(3);
        }
        layout.endSection();
    }

    private float sectionHeight(Layout layout, SectionConfig section, JsonNode data, JsonNode content) throws IOException {
        return switch (section.type()) {
            case "summary" -> {
                String summary = value(data, "summary");
                yield summary.isBlank() ? 0 : layout.headingHeight() + layout.textHeight(summary, layout.bodyFont, 10.5f) + 8;
            }
            case "skills" -> {
                List<String> skills = new ArrayList<>();
                if (content.isArray()) content.forEach(item -> {
                    String skill = item.isTextual() ? item.asText() : item.path("name").asText("");
                    if (!skill.isBlank()) skills.add(skill);
                });
                yield skills.isEmpty() ? 0 : layout.headingHeight()
                        + layout.textHeight(String.join("  |  ", skills), layout.bodyFont, 10) + 8;
            }
            case "certifications", "achievements", "unrecognizedContent", "custom" ->
                    stringSectionHeight(layout, content);
            case "experience" -> itemsSectionHeight(layout, content,
                    new String[]{"title", "company", "period"}, true);
            case "education" -> educationSectionHeight(layout, content);
            case "projects" -> itemsSectionHeight(layout, content,
                    new String[]{"title", "period"}, true);
            default -> 0;
        };
    }

    private float stringSectionHeight(Layout layout, JsonNode values) throws IOException {
        if (!values.isArray()) return 0;
        float height = layout.headingHeight();
        boolean hasContent = false;
        for (JsonNode item : values) {
            String text = item.asText("").trim();
            if (text.isBlank()) continue;
            hasContent = true;
            height += layout.bulletHeight(text);
        }
        return hasContent ? height + 6 : 0;
    }

    private float sectionFirstContentHeight(Layout layout, SectionConfig section, JsonNode data, JsonNode content)
            throws IOException {
        return switch (section.type()) {
            case "summary" -> layout.textHeight(value(data, "summary"), layout.bodyFont, 10.5f);
            case "skills" -> {
                List<String> skills = new ArrayList<>();
                if (content.isArray()) content.forEach(item -> {
                    String skill = item.isTextual() ? item.asText() : item.path("name").asText("");
                    if (!skill.isBlank()) skills.add(skill);
                });
                yield skills.isEmpty() ? 0
                        : layout.textHeight(String.join("  |  ", skills), layout.bodyFont, 10);
            }
            case "certifications", "achievements", "unrecognizedContent", "custom" -> {
                float height = 0;
                if (content.isArray()) {
                    for (JsonNode item : content) {
                        if (!item.asText("").isBlank()) {
                            height = layout.bulletHeight(item.asText());
                            break;
                        }
                    }
                }
                yield height;
            }
            case "experience" -> firstItemHeight(layout, content, new String[]{"title", "company", "period"}, true);
            case "education" -> content.isArray() && !content.isEmpty()
                    ? educationEntryHeight(layout, content.get(0)) : 0;
            case "projects" -> firstItemHeight(layout, content, new String[]{"title", "period"}, true);
            default -> 0;
        };
    }

    private float firstItemHeight(Layout layout, JsonNode items, String[] fields, boolean bullets) throws IOException {
        return items.isArray() && !items.isEmpty() ? itemHeight(layout, items.get(0), fields, bullets) : 0;
    }

    private float itemsSectionHeight(Layout layout, JsonNode items, String[] fields, boolean bullets) throws IOException {
        if (!items.isArray() || items.isEmpty()) return 0;
        float height = layout.headingHeight();
        for (JsonNode item : items) height += itemHeight(layout, item, fields, bullets);
        return height;
    }

    private float educationSectionHeight(Layout layout, JsonNode entries) throws IOException {
        if (!entries.isArray() || entries.isEmpty()) return 0;
        float height = layout.headingHeight();
        for (JsonNode entry : entries) height += educationEntryHeight(layout, entry);
        return height;
    }

    private float educationEntryHeight(Layout layout, JsonNode entry) throws IOException {
        float height = layout.educationRowHeight(
                value(entry, "degree"), value(entry, "institution"), value(entry, "period"));
        String score = value(entry, "score");
        if (!score.isBlank()) {
            height += layout.textHeight(score, layout.bodyFont, 9.5f) + 2;
        }
        return height + 3;
    }

    private float itemHeight(Layout layout, JsonNode item, String[] fields, boolean bullets) throws IOException {
        String primary = value(item, fields[0]);
        String secondary = fields.length > 1 ? value(item, fields[1]) : "";
        String date = fields.length > 2 ? value(item, fields[2]) : "";
        String titleLine = primary + (secondary.isBlank() ? "" : " - " + secondary)
                + (date.isBlank() ? "" : "  |  " + date);
        float height = titleLine.isBlank() ? 0 : layout.textHeight(titleLine, layout.boldFont, 10.5f) + 2;
        String location = value(item, "location");
        if (!location.isBlank()) height += layout.textHeight(location, layout.bodyFont, 9.5f) + 2;
        if (fields.length > 3 && !value(item, fields[3]).isBlank()) {
            height += layout.textHeight(value(item, fields[3]), layout.bodyFont, 9.5f) + 2;
        }
        String description = value(item, "description");
        if (!description.isBlank()) height += layout.textHeight(description, layout.bodyFont, 10) + 2;
        String link = value(item, "link");
        if (!link.isBlank()) height += layout.textHeight(link, layout.bodyFont, 9.5f) + 2;
        JsonNode technologies = item.path("technologies");
        if (technologies.isArray() && !technologies.isEmpty()) {
            List<String> names = new ArrayList<>();
            technologies.forEach(value -> names.add(value.asText()));
            height += layout.textHeight("Technologies: " + String.join(", ", names), layout.bodyFont, 9.5f) + 2;
        }
        JsonNode points = item.path("bullets");
        if (bullets && points.isArray()) {
            for (JsonNode point : points) {
                if (!point.asText().isBlank()) height += layout.bulletHeight(point.asText());
            }
        }
        return height + 5;
    }

    private List<SectionConfig> sectionLayout(JsonNode savedLayout) {
        Map<String, SectionConfig> defaults = new LinkedHashMap<>();
        DEFAULT_SECTIONS.forEach(section -> defaults.put(section.id(), section));
        List<SectionConfig> sections = new ArrayList<>();
        java.util.Set<String> seen = new java.util.HashSet<>();
        if (savedLayout.isArray()) {
            for (int index = 0; index < savedLayout.size(); index++) {
                JsonNode saved = savedLayout.get(index);
                String id = saved.path("id").asText("");
                if (id.isBlank() || !seen.add(id)) continue;
                SectionConfig base = defaults.get(id);
                if (base != null) {
                    String heading = saved.path("heading").asText("").trim();
                    sections.add(new SectionConfig(
                            base.id(), base.type(), heading.isBlank() ? base.heading() : heading,
                            saved.path("order").asInt(index), false, saved.path("hidden").asBoolean(), null));
                } else if (saved.path("custom").asBoolean() && "custom".equals(saved.path("type").asText())
                        && !saved.path("heading").asText("").isBlank()) {
                    sections.add(new SectionConfig(
                            id, "custom", saved.path("heading").asText().trim(),
                            saved.path("order").asInt(index), true, saved.path("hidden").asBoolean(), saved.path("content")));
                } else {
                    seen.remove(id);
                }
            }
        }
        int nextOrder = sections.size();
        for (SectionConfig section : DEFAULT_SECTIONS) {
            if (!seen.contains(section.id())) {
                sections.add(new SectionConfig(section.id(), section.type(), section.heading(), nextOrder++, false, false, null));
            }
        }
        sections.sort(Comparator.comparingInt(SectionConfig::order));
        return sections;
    }

    private String value(JsonNode node, String field) {
        return node.path(field).asText("").trim();
    }

    private record SectionConfig(String id, String type, String heading, int order,
            boolean custom, boolean hidden, JsonNode content) { }

    private static PDColor color(int red, int green, int blue) {
        return new PDColor(new float[]{red / 255f, green / 255f, blue / 255f}, PDDeviceRGB.INSTANCE);
    }

    private static final class Layout {
        private final PDDocument document;
        private final float width;
        private final float left;
        private final float right;
        private final float top;
        private final float bottom;
        private final float contentWidth;
        private final PDColor ink = color(33, 40, 50);
        private final PDColor muted = color(95, 105, 118);
        private final PDColor accent;
        private final PDColor white = color(255, 255, 255);
        private final PDType1Font bodyFont;
        private final PDType1Font boldFont;
        private final PDType1Font titleFont;
        private final PDType1Font metaFont;
        private final PDType1Font headingFont;
        private final boolean professionalHeader;
        private final boolean centeredHeader;
        private final boolean headingDivider;
        private final float headingSize;
        private PDPageContentStream stream;
        private String headerName = "";
        private String currentSectionHeading = "";
        private boolean drawingSectionHeading;
        private float pageHeaderTop;
        private float pageContentTop;
        private float y;

        private Layout(PDDocument document, String template) throws IOException {
            this.document = document;
            this.width = PDRectangle.LETTER.getWidth();
            String selected = template.toLowerCase(Locale.ROOT);
            this.left = switch (selected) {
                case "minimal", "elegant" -> 64;
                case "professional" -> 50;
                case "tech" -> 48;
                case "creative" -> 52;
                default -> LEFT;
            };
            this.right = left;
            this.top = selected.equals("professional") ? 50 : TOP;
            this.bottom = selected.equals("minimal") || selected.equals("elegant") ? 54 : BOTTOM;
            this.contentWidth = width - left - right;
            this.accent = switch (selected) {
                case "professional" -> color(38, 48, 62);
                case "creative" -> color(15, 103, 169);
                case "tech" -> color(3, 105, 161);
                case "elegant" -> color(119, 72, 50);
                case "minimal" -> color(40, 45, 50);
                default -> color(37, 99, 180);
            };
            this.professionalHeader = selected.equals("professional");
            this.bodyFont = switch (selected) {
                case "minimal", "elegant" -> PDType1Font.TIMES_ROMAN;
                case "tech" -> PDType1Font.COURIER;
                default -> PDType1Font.HELVETICA;
            };
            this.boldFont = switch (selected) {
                case "minimal", "elegant" -> PDType1Font.TIMES_BOLD;
                case "tech" -> PDType1Font.COURIER_BOLD;
                default -> PDType1Font.HELVETICA_BOLD;
            };
            this.titleFont = selected.equals("elegant") ? PDType1Font.TIMES_BOLD : boldFont;
            this.metaFont = selected.equals("creative") ? PDType1Font.HELVETICA_OBLIQUE : bodyFont;
            this.headingFont = boldFont;
            this.headingSize = selected.equals("tech") ? 10 : 11;
            this.centeredHeader = selected.equals("minimal") || selected.equals("elegant");
            this.headingDivider = !selected.equals("minimal");
            newPage();
        }

        private void newPage() throws IOException {
            boolean firstPage = document.getNumberOfPages() == 0;
            if (stream != null) stream.close();
            PDPage page = new PDPage(PDRectangle.LETTER);
            document.addPage(page);
            stream = new PDPageContentStream(document, page);
            y = page.getMediaBox().getHeight() - top;
            if (professionalHeader && firstPage) {
                stream.setNonStrokingColor(accent);
                stream.addRect(0, page.getMediaBox().getHeight() - 112, width, 112);
                stream.fill();
                y = page.getMediaBox().getHeight() - 42;
            }
            if (!firstPage && !headerName.isBlank()) {
                if (!professionalHeader) y = page.getMediaBox().getHeight() - top;
                writeAligned(headerName, titleFont, 12, accent, 0, false, centeredHeader);
                y -= 5;
            }
            pageHeaderTop = y;
            pageContentTop = y;
            if (!firstPage && !currentSectionHeading.isBlank() && !drawingSectionHeading) {
                heading(currentSectionHeading + " (continued)");
            }
        }

        private void ensure(float height) throws IOException {
            if (y - height < bottom) newPage();
        }

        private float freshContentCapacity() {
            return pageHeaderTop - bottom;
        }

        private float freshBlockCapacity() {
            return pageContentTop - bottom;
        }

        private float headingHeight() {
            return 42;
        }

        private void ensureSection(float height, float firstContentHeight) throws IOException {
            float firstContentLimit = Math.max(20, freshContentCapacity() - headingHeight());
            float leadHeight = Math.min(height,
                    headingHeight() + Math.min(firstContentHeight, firstContentLimit));
            if (y - leadHeight < bottom) newPage();
        }

        private void ensureBlock(float height) throws IOException {
            if (height <= freshBlockCapacity() && y - height < bottom) {
                newPage();
            } else {
                ensure(Math.min(height, 18));
            }
        }

        private void heading(String text) throws IOException {
            boolean previousHeadingState = drawingSectionHeading;
            drawingSectionHeading = true;
            try {
                ensure(headingHeight());
                y -= 10;
                write(text.toUpperCase(Locale.ROOT), headingFont, headingSize, accent, 0, false);
                if (headingDivider) {
                    stream.setStrokingColor(accent);
                    stream.setLineWidth(professionalHeader ? 0.55f : 0.7f);
                    stream.moveTo(left, y - 3);
                    stream.lineTo(width - right, y - 3);
                    stream.stroke();
                }
                y -= 17;
                if (!currentSectionHeading.isBlank()) pageContentTop = y;
            } finally {
                drawingSectionHeading = previousHeadingState;
            }
        }

        private void startSection(String heading) {
            currentSectionHeading = heading;
        }

        private void endSection() {
            currentSectionHeading = "";
            pageContentTop = pageHeaderTop;
        }

        private void header(String name, String role, String contacts) throws IOException {
            headerName = name;
            if (professionalHeader) y = document.getPage(0).getMediaBox().getHeight() - 38;
            writeAligned(name, titleFont, 23, professionalHeader ? white : accent, 0, true, centeredHeader);
            if (!role.isBlank()) {
                writeAligned(role, metaFont, 12, professionalHeader ? white : muted, 3, false, centeredHeader);
            }
            if (!contacts.isBlank()) {
                paragraphAligned(contacts, metaFont, 9.5f,
                        professionalHeader ? white : ink, 12, centeredHeader);
            }
            if (professionalHeader) y -= 14;
            pageHeaderTop = y;
            pageContentTop = y;
        }

        private void paragraph(String text, PDType1Font font, float size, PDColor color, float after) throws IOException {
            paragraphAligned(text, font, size, color, after, false);
        }

        private void paragraphAligned(String text, PDType1Font font, float size, PDColor color,
                float after, boolean centered) throws IOException {
            for (String line : wrap(text, font, size, contentWidth)) {
                writeAligned(line, font, size, color, 3, false, centered);
            }
            y -= after;
        }

        private void bullet(String text) throws IOException {
            List<String> lines = wrap(text, bodyFont, 10, contentWidth - 14);
            ensure(lines.size() * 13 + 2);
            stream.beginText();
            stream.setFont(bodyFont, 10);
            stream.setNonStrokingColor(ink);
            stream.newLineAtOffset(left + 2, y);
            stream.showText("-");
            stream.endText();
            for (int i = 0; i < lines.size(); i++) {
                stream.beginText();
                stream.setFont(bodyFont, 10);
                stream.setNonStrokingColor(ink);
                stream.newLineAtOffset(left + 14, y);
                stream.showText(lines.get(i));
                stream.endText();
                y -= 13;
                if (y < bottom && i < lines.size() - 1) newPage();
            }
        }

        private void write(String text, PDType1Font font, float size, PDColor color, float after, boolean title) throws IOException {
            writeAligned(text, font, size, color, after, title, false);
        }

        private void writeAligned(String text, PDType1Font font, float size, PDColor color,
                float after, boolean title, boolean centered) throws IOException {
            List<String> lines = wrap(text, font, size, contentWidth);
            for (String line : lines) {
                ensure(size + 5);
                float x = left;
                if (centered) x += Math.max(0, (contentWidth - font.getStringWidth(line) * size / 1000f) / 2);
                stream.beginText();
                stream.setFont(font, size);
                stream.setNonStrokingColor(color);
                stream.newLineAtOffset(x, y);
                stream.showText(line);
                stream.endText();
                y -= title ? 27 : size + 4;
            }
            y -= after;
        }

        private void space(float amount) {
            y -= amount;
        }

        private float textHeight(String text, PDType1Font font, float size) throws IOException {
            return wrap(text, font, size, contentWidth).size() * (size + 4) + 3;
        }

        private float bulletHeight(String text) throws IOException {
            return wrap(text, bodyFont, 10, contentWidth - 14).size() * 13 + 2;
        }

        private void educationRow(String degree, String institution, String period) throws IOException {
            float leftWidth = educationLeftWidth(degree, institution);
            float periodWidth = period.isBlank() ? 0 : measuredWidth(period, metaFont, 9.5f);
            boolean rightAlignPeriod = !period.isBlank() && leftWidth + periodWidth + 16 <= contentWidth;
            boolean appendPeriod = !period.isBlank() && !rightAlignPeriod;
            float fullWidth = leftWidth + (appendPeriod
                    ? measuredWidth("  |  ", bodyFont, 9.5f) + periodWidth : 0);

            if (fullWidth <= contentWidth && fullWidth > 0) {
                float inlineSize = degree.isBlank() ? 9.5f : 10.5f;
                ensure(inlineSize + 5);
                float x = left;
                if (!degree.isBlank()) {
                    drawSpan(degree, boldFont, 10.5f, ink, x, y);
                    x += measuredWidth(degree, boldFont, 10.5f);
                }
                if (!institution.isBlank()) {
                    if (x > left) {
                        String separator = "  |  ";
                        drawSpan(separator, bodyFont, 9.5f, muted, x, y);
                        x += measuredWidth(separator, bodyFont, 9.5f);
                    }
                    drawSpan(institution, bodyFont, 9.5f, muted, x, y);
                }
                if (appendPeriod) {
                    String separator = "  |  ";
                    x = left + leftWidth;
                    drawSpan(separator, bodyFont, 9.5f, muted, x, y);
                    x += measuredWidth(separator, bodyFont, 9.5f);
                    drawSpan(period, metaFont, 9.5f, muted, x, y);
                }
                if (rightAlignPeriod) {
                    float dateX = width - right - periodWidth;
                    drawSpan(period, metaFont, 9.5f, muted, dateX, y);
                }
                y -= inlineSize + 8;
                return;
            }

            if (!degree.isBlank()) paragraph(degree, boldFont, 10.5f, ink, 2);
            if (!institution.isBlank()) paragraph(institution, bodyFont, 9.5f, muted, 2);
            if (!period.isBlank()) paragraph(period, metaFont, 9.5f, muted, 2);
        }

        private float educationRowHeight(String degree, String institution, String period) throws IOException {
            float leftWidth = educationLeftWidth(degree, institution);
            float periodWidth = period.isBlank() ? 0 : measuredWidth(period, metaFont, 9.5f);
            boolean rightAlignPeriod = !period.isBlank() && leftWidth + periodWidth + 16 <= contentWidth;
            float fullWidth = leftWidth + (!period.isBlank() && !rightAlignPeriod
                    ? measuredWidth("  |  ", bodyFont, 9.5f) + periodWidth : 0);
            if (fullWidth > 0 && fullWidth <= contentWidth) {
                return (degree.isBlank() ? 9.5f : 10.5f) + 8;
            }
            float height = 0;
            if (!degree.isBlank()) height += textHeight(degree, boldFont, 10.5f) + 2;
            if (!institution.isBlank()) height += textHeight(institution, bodyFont, 9.5f) + 2;
            if (!period.isBlank()) height += textHeight(period, metaFont, 9.5f) + 2;
            return height;
        }

        private float educationLeftWidth(String degree, String institution) throws IOException {
            float width = 0;
            if (!degree.isBlank()) width += measuredWidth(degree, boldFont, 10.5f);
            if (!institution.isBlank()) {
                if (!degree.isBlank()) width += measuredWidth("  |  ", bodyFont, 9.5f);
                width += measuredWidth(institution, bodyFont, 9.5f);
            }
            return width;
        }

        private float measuredWidth(String text, PDType1Font font, float size) throws IOException {
            return font.getStringWidth(safeText(text, font)) * size / 1000f;
        }

        private void drawSpan(String text, PDType1Font font, float size, PDColor color, float x, float baseline)
                throws IOException {
            stream.beginText();
            stream.setFont(font, size);
            stream.setNonStrokingColor(color);
            stream.newLineAtOffset(x, baseline);
            stream.showText(safeText(text, font));
            stream.endText();
        }

        private void closeStream() throws IOException {
            stream.close();
        }

        private List<String> wrap(String text, PDType1Font font, float size, float maxWidth) throws IOException {
            List<String> result = new ArrayList<>();
            StringBuilder line = new StringBuilder();
            for (String word : safeText(text, font).replaceAll("\\s+", " ").trim().split(" ")) {
                if (font.getStringWidth(word) * size / 1000f > maxWidth) {
                    if (!line.isEmpty()) {
                        result.add(line.toString());
                        line.setLength(0);
                    }
                    for (int offset = 0; offset < word.length();) {
                        int codePoint = word.codePointAt(offset);
                        String character = new String(Character.toChars(codePoint));
                        if (!line.isEmpty() && font.getStringWidth(line + character) * size / 1000f > maxWidth) {
                            result.add(line.toString());
                            line.setLength(0);
                        }
                        line.append(character);
                        offset += Character.charCount(codePoint);
                    }
                    result.add(line.toString());
                    line.setLength(0);
                    continue;
                }
                String candidate = line.isEmpty() ? word : line + " " + word;
                if (!line.isEmpty() && font.getStringWidth(candidate) * size / 1000f > maxWidth) {
                    result.add(line.toString());
                    line = new StringBuilder(word);
                } else {
                    line = new StringBuilder(candidate);
                }
            }
            if (!line.isEmpty()) result.add(line.toString());
            return result;
        }

        private String safeText(String text, PDType1Font font) throws IOException {
            StringBuilder result = new StringBuilder();
            for (int offset = 0; offset < text.length();) {
                int codePoint = text.codePointAt(offset);
                String character = new String(Character.toChars(codePoint));
                try {
                    font.getStringWidth(character);
                    result.append(character);
                } catch (IllegalArgumentException e) {
                    result.append('?');
                }
                offset += Character.charCount(codePoint);
            }
            return result.toString();
        }
    }
}
