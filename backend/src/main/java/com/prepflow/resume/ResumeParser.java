package com.prepflow.resume;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
public class ResumeParser {
    private static final Pattern EMAIL = Pattern.compile("[\\w.+-]+@[\\w.-]+\\.[A-Za-z]{2,}");
    private static final Pattern PHONE = Pattern.compile("(?<!\\w)\\+?\\d(?:[\\d\\s().-]{6,}\\d)(?!\\w)");
    private static final Pattern URL = Pattern.compile("(?i)(?:https?://|www\\.)\\S+|(?:github|linkedin)\\.com/\\S+");
    private static final Pattern LINKEDIN = Pattern.compile(
            "(?:https?://)?(?:www\\.)?linkedin\\.com/[^\\s|,;]+", Pattern.CASE_INSENSITIVE);
    private static final Pattern GITHUB = Pattern.compile(
            "(?:https?://)?(?:www\\.)?github\\.com/[^\\s|,;]+", Pattern.CASE_INSENSITIVE);
    private static final Pattern DATE = Pattern.compile(
            "(?i)(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?[\\s/]+)?(?:19|20)\\d{2}(?:\\s*[-–—]|\\s+to\\s+|\\s*[-–—]\\s*)(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?[\\s/]+)?(?:(?:19|20)\\d{2}|present|current|now)");
    private static final Pattern SINGLE_DATE = Pattern.compile(
            "(?i)(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?[\\s/]+)?(?:19|20)\\d{2}");
    private static final Pattern DEGREE = Pattern.compile(
            "(?i)\\b(bachelor|master|doctor|ph\\.?d|b\\.?s\\.?|b\\.?a\\.?|m\\.?s\\.?|m\\.?a\\.?|mba|associate|diploma|certificate|degree)\\b");
    private static final Pattern TITLE = Pattern.compile(
            "(?i)\\b(engineer|developer|manager|designer|architect|analyst|consultant|scientist|specialist|director|lead|officer|administrator|intern|accountant|nurse|teacher|researcher|executive|technician|programmer|coordinator|founder|editor|writer|recruiter)\\b");
    private static final Set<String> SECTION_ALIASES = Set.of(
            "personal information", "personal details", "contact", "contact information", "contact details",
            "professional summary", "summary", "profile", "professional profile", "career summary",
            "career profile", "career objective", "professional objective", "objective", "about me",
            "education", "academic background", "academics",
            "qualifications", "educational background", "skills", "technical skills", "core skills",
            "key skills", "key qualifications", "languages", "competencies", "core competencies", "technical competencies", "expertise",
            "technologies", "technology stack", "tech stack", "tools",
            "experience", "work experience", "professional experience", "employment", "employment history",
            "work history", "career history", "professional history",
            "projects", "selected projects", "relevant projects", "personal projects", "academic projects",
            "certification", "certifications", "licenses", "licenses and certifications", "certifications and licenses",
            "credentials", "achievements", "awards", "honors", "honours", "accomplishments",
            "certifications & licenses", "licenses & certifications", "achievements & awards",
            "awards and honors", "honors and awards"
    );
    private static final List<String> REVIEW_SECTIONS = List.of(
            "Personal information", "Professional summary", "Education", "Skills",
            "Work experience", "Projects", "Certifications", "Achievements"
    );
    private static final List<String> PERSONAL_FIELDS = List.of(
            "Full name", "Professional title", "Email", "Phone", "Location", "LinkedIn", "GitHub"
    );

    private final ObjectMapper mapper;

    public ResumeParser(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    public ParsedResume parse(String text) {
        ObjectNode data = emptyResume();
        String source = text == null ? "" : text;
        List<String> lines = source.lines().map(String::trim).filter(line -> !line.isBlank()).toList();
        if (lines.isEmpty()) {
            return report(data, true);
        }

        Map<String, List<String>> sections = new LinkedHashMap<>();
        sections.put("intro", new ArrayList<>());
        sections.put("unknown", new ArrayList<>());
        String current = "intro";
        for (String line : lines) {
            Heading heading = heading(line);
            if (heading != null && current.equals("projects") && isProjectDetail(line)) heading = null;
            if (heading != null) {
                current = heading.section();
                sections.computeIfAbsent(current, ignored -> new ArrayList<>());
                if (!heading.inlineContent().isBlank()) sections.get(current).add(heading.inlineContent());
            } else if ((!current.equals("intro") || line.endsWith(":"))
                    && looksLikeUnrecognizedHeading(line, current)) {
                current = "unknown";
                sections.get(current).add(line);
            } else {
                sections.computeIfAbsent(current, ignored -> new ArrayList<>()).add(line);
            }
        }

        extractPersonalInfo(data, source, lines, sections.getOrDefault("intro", List.of()),
                sections.getOrDefault("personal", List.of()));
        List<String> summary = sections.getOrDefault("summary", List.of());
        String summaryText = String.join(" ", summary).trim();
        if (summaryText.isBlank()) {
            var personal = data.path("personalInfo");
            summaryText = sections.getOrDefault("intro", List.of()).stream()
                    .filter(line -> !isContactOrLabel(line) && !isLocationLine(line))
                    .filter(line -> !line.equalsIgnoreCase(personal.path("name").asText(""))
                            && !line.equalsIgnoreCase(personal.path("title").asText("")))
                    .filter(line -> !line.contains(":"))
                    .collect(java.util.stream.Collectors.joining(" "));
        }
        data.put("summary", summaryText);
        extractSkills(data.putArray("skills"), sections.getOrDefault("skills", List.of()));
        extractEducation(data.putArray("education"), sections.getOrDefault("education", List.of()));
        extractExperience(data.putArray("experience"), sections.getOrDefault("experience", List.of()));
        extractProjects(data.putArray("projects"), sections.getOrDefault("projects", List.of()));
        extractTextItems(data.putArray("certifications"), sections.getOrDefault("certifications", List.of()));
        extractTextItems(data.putArray("achievements"), sections.getOrDefault("achievements", List.of()));
        extractTextItems(data.putArray("unrecognizedContent"), sections.getOrDefault("unknown", List.of()));
        return report(data, false);
    }

    public static ObjectNode emptyResume() {
        ObjectMapper mapper = new ObjectMapper();
        ObjectNode data = mapper.createObjectNode();
        ObjectNode personal = data.putObject("personalInfo");
        for (String field : List.of("name", "title", "email", "phone", "location", "linkedin", "github", "website")) {
            personal.put(field, "");
        }
        data.put("summary", "");
        for (String section : List.of(
                "education", "skills", "experience", "projects", "certifications", "achievements", "unrecognizedContent")) {
            data.putArray(section);
        }
        return data;
    }

    private ParsedResume report(ObjectNode data, boolean noSelectableText) {
        List<String> extractedSections = new ArrayList<>();
        List<String> sectionsToReview = new ArrayList<>();
        if (hasPersonalInfo(data)) extractedSections.add("Personal information");
        else sectionsToReview.add("Personal information");
        addSectionStatus(data.path("summary").asText().isBlank(), "Professional summary", extractedSections, sectionsToReview);
        addSectionStatus(data.path("education").isEmpty() || educationNeedsReview(data.path("education")),
                "Education", extractedSections, sectionsToReview);
        addSectionStatus(data.path("skills").isEmpty(), "Skills", extractedSections, sectionsToReview);
        addSectionStatus(data.path("experience").isEmpty(), "Work experience", extractedSections, sectionsToReview);
        addSectionStatus(data.path("projects").isEmpty(), "Projects", extractedSections, sectionsToReview);
        addSectionStatus(data.path("certifications").isEmpty(), "Certifications", extractedSections, sectionsToReview);
        addSectionStatus(data.path("achievements").isEmpty(), "Achievements", extractedSections, sectionsToReview);

        List<String> fieldsExtracted = new ArrayList<>();
        List<String> fieldsToReview = new ArrayList<>();
        var personal = data.path("personalInfo");
        List<String> values = List.of(
                personal.path("name").asText("").trim(), personal.path("title").asText("").trim(),
                personal.path("email").asText("").trim(), personal.path("phone").asText("").trim(),
                personal.path("location").asText("").trim(), personal.path("linkedin").asText("").trim(),
                personal.path("github").asText("").trim());
        for (int i = 0; i < PERSONAL_FIELDS.size(); i++) {
            (values.get(i).isBlank() ? fieldsToReview : fieldsExtracted).add(PERSONAL_FIELDS.get(i));
        }

        List<String> warnings = new ArrayList<>();
        if (noSelectableText) warnings.add("No selectable text was found. This may be a scanned PDF; OCR has not been performed.");
        for (String section : sectionsToReview) warnings.add(section + " requires manual review.");
        for (String field : fieldsToReview) warnings.add(field + " was not detected; review Personal Information.");
        if (!data.path("unrecognizedContent").isEmpty()) {
            warnings.add("Some content could not be categorized and is preserved under Other extracted content for review.");
        }
        return new ParsedResume(data, warnings, extractedSections, sectionsToReview,
                fieldsExtracted, fieldsToReview, noSelectableText);
    }

    private void addSectionStatus(
            boolean missing,
            String name,
            List<String> extracted,
            List<String> review
    ) {
        (missing ? review : extracted).add(name);
    }

    private boolean hasPersonalInfo(ObjectNode data) {
        var personal = data.path("personalInfo");
        for (String field : List.of("name", "title", "email", "phone", "location", "linkedin", "github")) {
            if (!personal.path(field).asText().isBlank()) return true;
        }
        return false;
    }

    private boolean educationNeedsReview(com.fasterxml.jackson.databind.JsonNode education) {
        if (!education.isArray()) return true;
        for (var entry : education) {
            if (entry.path("degree").asText().isBlank() || entry.path("institution").asText().isBlank()) {
                return true;
            }
        }
        return false;
    }

    private void extractPersonalInfo(
            ObjectNode data,
            String source,
            List<String> allLines,
            List<String> intro,
            List<String> personalLines
    ) {
        ObjectNode personal = data.with("personalInfo");
        for (String line : allLines) {
            Matcher field = Pattern.compile(
                    "^(full\\s+name|name|candidate|professional\\s+title|current\\s+title|headline|title|role|position|location|city|email|e-mail|phone|mobile|telephone|linkedin|github)\\s*[:|\\-]\\s*(.+)$",
                    Pattern.CASE_INSENSITIVE).matcher(line);
            if (field.matches()) {
                String key = field.group(1).toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
                String value = field.group(2).trim();
                switch (key) {
                    case "full name", "name", "candidate" -> setIfBlank(personal, "name", value);
                    case "professional title", "current title", "headline", "title", "role", "position" -> setIfBlank(personal, "title", value);
                    case "location", "city" -> setIfBlank(personal, "location", value);
                    case "email", "e-mail" -> setIfBlank(personal, "email", value);
                    case "phone", "mobile", "telephone" -> setIfBlank(personal, "phone", value);
                    case "linkedin" -> setIfBlank(personal, "linkedin", trimLink(value));
                    case "github" -> setIfBlank(personal, "github", trimLink(value));
                    default -> { }
                }
            }
        }

        setIfBlank(personal, "email", find(EMAIL, source));
        setIfBlank(personal, "linkedin", trimLink(find(LINKEDIN, source)));
        setIfBlank(personal, "github", trimLink(find(GITHUB, source)));
        String phone = findPhone(allLines);
        setIfBlank(personal, "phone", phone);

        List<String> candidates = new ArrayList<>();
        for (String line : intro) {
            if (isContactOrLabel(line)) continue;
            if (isLocationLine(line)) {
                setIfBlank(personal, "location", line);
                continue;
            }
            candidates.add(line);
        }
        for (String line : personalLines) {
            if (isContactOrLabel(line)) continue;
            if (isLocationLine(line)) setIfBlank(personal, "location", line);
            else if (!line.contains(":")) candidates.add(line);
        }

        if (personal.path("name").asText().isBlank()) {
            String name = candidates.stream().filter(this::looksLikeName).findFirst().orElse("");
            if (name.isBlank()) name = candidates.stream().filter(line -> !looksLikeTitle(line)).findFirst().orElse("");
            setIfBlank(personal, "name", name);
        }
        if (personal.path("title").asText().isBlank()) {
            String currentName = personal.path("name").asText();
            String title = candidates.stream()
                    .filter(line -> !line.equalsIgnoreCase(currentName))
                    .filter(this::looksLikeTitle)
                    .findFirst().orElse("");
            setIfBlank(personal, "title", title);
        }
    }

    private void extractSkills(ArrayNode target, List<String> lines) {
        Set<String> values = new LinkedHashSet<>();
        for (String raw : lines) {
            String line = cleanLine(raw).replaceFirst(
                    "(?i)^(languages?|frameworks?|libraries|tools|platforms|databases?|cloud|methodologies|other skills)\\s*:\\s*", "");
            for (String part : line.split("\\s*[,;|•·]\\s*")) {
                String value = part.trim();
                if (!value.isBlank()) values.add(value);
            }
        }
        values.forEach(target::add);
    }

    private void extractEducation(ArrayNode target, List<String> lines) {
        ObjectNode current = null;
        for (String raw : lines) {
            String line = cleanLine(raw);
            if (line.isBlank()) continue;
            String[] parts = splitFields(line);
            if (parts.length > 1) {
                current = target.addObject();
                current.put("degree", "");
                current.put("institution", "");
                current.put("period", "");
                current.put("score", "");
                for (String part : parts) {
                    if (part.isBlank()) continue;
                    if (current.path("period").asText().isBlank() && containsDate(part)) {
                        current.put("period", findDate(part));
                    }
                    String field = stripDate(part).replaceAll("^[|,–—-]+|[|,–—-]+$", "").trim();
                    if (field.isBlank()) continue;
                    if (current.path("degree").asText().isBlank() && looksLikeDegree(field)) {
                        current.put("degree", field);
                    } else if (current.path("institution").asText().isBlank() && looksLikeInstitution(field)) {
                        current.put("institution", field);
                    } else if (current.path("degree").asText().isBlank()) {
                        current.put("degree", field);
                    } else if (current.path("institution").asText().isBlank()) {
                        current.put("institution", field);
                    } else {
                        current.put("score", append(current.path("score").asText(), field));
                    }
                }
                continue;
            }
            if (current != null && isDateOnly(line) && current.path("period").asText().isBlank()) {
                current.put("period", line);
            } else if (current == null || (looksLikeDegree(line) && !current.path("degree").asText().isBlank())) {
                current = target.addObject();
                current.put("degree", looksLikeDegree(line) ? line : "");
                current.put("institution", looksLikeInstitution(line) ? line : "");
                current.put("period", findDate(line));
                current.put("score", "");
            } else if (looksLikeInstitution(line) && !current.path("institution").asText().isBlank()) {
                current = target.addObject();
                current.put("degree", "");
                current.put("institution", line);
                current.put("period", findDate(line));
                current.put("score", "");
            } else if (current.path("degree").asText().isBlank() && looksLikeDegree(line)) {
                current.put("degree", line);
            } else if (current.path("institution").asText().isBlank() && looksLikeInstitution(line)) {
                current.put("institution", line);
            } else if (current.path("period").asText().isBlank() && containsDate(line)) {
                current.put("period", findDate(line));
            } else if (!current.path("institution").asText().isBlank() && current.path("period").asText().isBlank()) {
                current.put("period", line);
            } else if (current.path("degree").asText().isBlank()) {
                current.put("degree", line);
            } else if (current.path("institution").asText().isBlank()) {
                current.put("institution", line);
            } else {
                current.put("score", append(current.path("score").asText(), line));
            }
        }
    }

    private void extractExperience(ArrayNode target, List<String> lines) {
        ObjectNode current = null;
        for (String raw : lines) {
            String line = cleanLine(raw);
            if (line.isBlank()) continue;
            boolean bullet = isBullet(raw);
            String[] parts = splitFields(line);
            if (!bullet && parts.length > 1) {
                current = newExperience(target, parts[0], parts[1],
                        parts.length > 2 ? parts[2] : findDate(line));
                continue;
            }
            if (current == null) {
                String date = findDate(line);
                current = newExperience(target, removeDate(line), "", date);
                continue;
            }
            if (isDateOnly(line) && current.path("period").asText().isBlank()) {
                current.put("period", line);
            } else if (current.path("company").asText().isBlank() && !bullet && !looksLikeTitle(line)) {
                current.put("company", line);
            } else if (!bullet && looksLikeTitle(line)
                    && (!current.path("company").asText().isBlank() || !current.path("bullets").isEmpty())) {
                current = newExperience(target, removeDate(line), "", findDate(line));
            } else {
                addBullet(current, line);
            }
        }
    }

    private ObjectNode newExperience(ArrayNode target, String title, String company, String period) {
        ObjectNode item = target.addObject();
        item.put("title", stripDate(title).trim());
        item.put("company", stripDate(company).trim());
        item.put("period", period == null || period.isBlank() ? findDate(title + " " + company) : period.trim());
        item.put("location", "");
        item.putArray("bullets");
        return item;
    }

    private void extractProjects(ArrayNode target, List<String> lines) {
        ObjectNode current = null;
        for (String raw : lines) {
            String line = cleanLine(raw);
            if (line.isBlank()) continue;
            boolean bullet = isBullet(raw);
            String[] parts = splitFields(line);
            if (!bullet && (current == null || parts.length > 1 || looksLikeProjectTitle(line) && !current.path("bullets").isEmpty())) {
                current = target.addObject();
                current.put("title", parts[0]);
                current.put("period", parts.length > 1 ? parts[1] : findDate(line));
                current.put("description", parts.length > 2 ? parts[2] : "");
                current.put("link", find(LINKEDIN, line));
                current.putArray("technologies");
                current.putArray("bullets");
            } else if (current != null && line.matches("(?i)^(technologies|tech stack|tools)\\s*:\\s*.*")) {
                String values = line.replaceFirst("(?i)^(technologies|tech stack|tools)\\s*:\\s*", "");
                for (String value : values.split("[,;|]")) {
                    if (!value.isBlank()) current.withArray("technologies").add(value.trim());
                }
            } else if (current != null && URL.matcher(line).find()) {
                current.put("link", trimLink(find(URL, line)));
            } else if (current != null) {
                addBullet(current, line);
            }
        }
    }

    private void extractTextItems(ArrayNode target, List<String> lines) {
        for (String raw : lines) {
            String line = cleanLine(raw);
            if (!line.isBlank()) target.add(line);
        }
    }

    private Heading heading(String raw) {
        String line = raw.replaceFirst("^\\d+[.)]?\\s*", "").trim();
        String candidate = line;
        String inline = "";
        int colon = line.indexOf(':');
        if (colon > 0) {
            candidate = line.substring(0, colon).trim();
            inline = line.substring(colon + 1).trim();
        }
        String canonical = canonicalSection(candidate);
        if (canonical != null) return new Heading(canonical, inline);

        String normalized = normalizeHeadingText(line);
        canonical = canonicalSection(normalized);
        return canonical == null ? null : new Heading(canonical, "");
    }

    private String canonicalSection(String heading) {
        String normalized = normalizeHeadingText(heading);
        if (SECTION_ALIASES.contains(normalized)) {
            if (Set.of("personal information", "personal details", "contact", "contact information", "contact details").contains(normalized)) return "personal";
            if (Set.of("professional summary", "summary", "profile", "professional profile", "career summary", "career profile", "career objective", "professional objective", "objective", "about me").contains(normalized)) return "summary";
            if (Set.of("education", "academic background", "academics", "qualifications", "educational background").contains(normalized)) return "education";
            if (Set.of("skills", "technical skills", "core skills", "key skills", "key qualifications", "languages", "competencies", "core competencies", "technical competencies", "expertise", "technologies", "technology stack", "tech stack", "tools").contains(normalized)) return "skills";
            if (Set.of("experience", "work experience", "professional experience", "employment", "employment history", "work history", "career history", "professional history").contains(normalized)) return "experience";
            if (Set.of("projects", "selected projects", "relevant projects", "personal projects", "academic projects").contains(normalized)) return "projects";
            if (Set.of("certification", "certifications", "licenses", "licenses and certifications", "certifications and licenses", "certifications & licenses", "licenses & certifications", "credentials").contains(normalized)) return "certifications";
            if (Set.of("achievements", "awards", "honors", "honours", "accomplishments", "achievements & awards", "awards and honors", "honors and awards").contains(normalized)) return "achievements";
            return "achievements";
        }
        if (normalized.matches("(?:work|professional|career|employment) experience")) return "experience";
        if (normalized.matches("(?:selected|relevant|personal|academic) projects")) return "projects";
        if (normalized.matches("(?:technical|core|key) skills")) return "skills";
        return null;
    }

    private String normalizeHeadingText(String heading) {
        return heading.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9 &/]+", " ")
                .replaceAll("\\s+", " ").trim();
    }

    private boolean looksLikeUnrecognizedHeading(String line, String current) {
        if (line.length() > 64 || line.contains("@") || line.matches(".*\\d{3,}.*")) return false;
        if (line.endsWith(":")) return true;
        if (current.equals("skills")) return false;
        if (current.equals("education") && (looksLikeDegree(line) || looksLikeInstitution(line))) return false;
        if ((current.equals("experience") || current.equals("projects"))
                && (looksLikeTitle(line) || looksLikeProjectTitle(line) || isBullet(line))) return false;
        return line.equals(line.toUpperCase(Locale.ROOT))
                && line.matches("[A-Z][A-Z &/()'-]{2,63}")
                && line.trim().split("\\s+").length <= 8;
    }

    private boolean isProjectDetail(String line) {
        return line.matches("(?i)^(technologies|tech stack|tools|link|url|description)\\s*:\\s*.+");
    }

    private void addBullet(ObjectNode item, String value) {
        ArrayNode bullets = item.withArray("bullets");
        String cleaned = cleanLine(value);
        if (cleaned.isBlank()) return;
        if (!bullets.isEmpty() && !isBullet(value) && !looksLikeTitle(cleaned)
                && cleaned.length() < 100 && !cleaned.matches("^[A-Z].*[.!?]$")) {
            int last = bullets.size() - 1;
            bullets.set(last, mapper.getNodeFactory().textNode(bullets.get(last).asText() + " " + cleaned));
        } else {
            bullets.add(cleaned);
        }
    }

    private String[] splitFields(String line) {
        String[] parts = line.split("\\s*(?:\\||\\u2022)\\s*", 4);
        if (parts.length > 1) return parts;
        Matcher at = Pattern.compile("(?i)^(.+?)\\s+at\\s+(.+?)\\s*(\\((?:19|20)\\d{2}.*\\))?$").matcher(line);
        if (at.matches()) {
            String period = at.group(3) == null ? findDate(line) : at.group(3).replaceAll("[()]","");
            return period.isBlank() ? new String[]{at.group(1).trim(), at.group(2).trim()}
                    : new String[]{at.group(1).trim(), at.group(2).trim(), period};
        }
        return new String[]{line};
    }

    private boolean isContactOrLabel(String line) {
        return EMAIL.matcher(line).find() || PHONE.matcher(line).find()
                || LINKEDIN.matcher(line).find() || GITHUB.matcher(line).find()
                || line.matches("(?i)^(full\\s+name|name|candidate|professional\\s+title|current\\s+title|headline|title|role|position|location|city|email|e-mail|phone|mobile|telephone|linkedin|github)\\s*[:|\\-].*");
    }

    private boolean isLocationLine(String line) {
        return line.matches("(?i)^location\\s*[:|\\-].*")
                || line.matches(".*,[\\s]*[A-Z]{2,3}$")
                || line.matches(".*,[\\s]*[A-Z][a-z]+(?:\\s+[A-Z][a-z]+){0,2}$");
    }

    private boolean looksLikeName(String line) {
        String value = cleanLine(line).replaceAll("[,|]+$", "").trim();
        return value.matches("(?i)[\\p{L}][\\p{L}'’-]*(?:\\s+[\\p{L}][\\p{L}'’-]*){1,5}")
                && !looksLikeTitle(value) && !containsDate(value);
    }

    private boolean looksLikeTitle(String line) {
        String normalized = line.trim();
        return normalized.length() <= 64
                && normalized.split("\\s+").length <= 8
                && !normalized.matches(".*[.!?;].*")
                && !normalized.matches("(?i).*(\\bwith\\b|\\band\\b|\\bfor\\b|\\bwho\\b|\\bbuilding\\b|\\bdeveloping\\b|\\bleading\\b|\\bdelivering\\b|\\bfocused\\b|\\bseeking\\b|\\bpassionate\\b).*")
                && TITLE.matcher(normalized).find();
    }

    private boolean looksLikeDegree(String line) {
        return DEGREE.matcher(line).find();
    }

    private boolean looksLikeInstitution(String line) {
        return line.matches("(?i).*(university|college|institute|school|academy|polytechnic).*");
    }

    private boolean looksLikeProjectTitle(String line) {
        return line.length() < 80 && !line.endsWith(".") && !containsDate(line);
    }

    private boolean isBullet(String line) {
        return line.matches("^\\s*[•●▪◦*-–—]\\s+.*");
    }

    private boolean isDateOnly(String line) {
        return containsDate(line) && stripDate(line).isBlank();
    }

    private boolean containsDate(String line) {
        return DATE.matcher(line).find() || SINGLE_DATE.matcher(line).find();
    }

    private String findDate(String line) {
        Matcher matcher = DATE.matcher(line);
        if (matcher.find()) return matcher.group().trim();
        matcher = SINGLE_DATE.matcher(line);
        return matcher.find() ? matcher.group().trim() : "";
    }

    private String removeDate(String line) {
        return stripDate(line).trim();
    }

    private String stripDate(String line) {
        return SINGLE_DATE.matcher(DATE.matcher(line).replaceAll(""))
                .replaceAll("").replaceAll("[|,–—-]+$", "").trim();
    }

    private String findPhone(List<String> lines) {
        for (String line : lines) {
            if (line.matches("(?i).*\\b(phone|mobile|telephone|tel)\\b.*")) {
                String candidate = findPhoneMatch(line);
                if (!candidate.isBlank()) return candidate;
            }
        }
        for (String line : lines) {
            if (EMAIL.matcher(line).find()) {
                String candidate = findPhoneMatch(line);
                if (!candidate.isBlank()) return candidate;
            }
        }
        for (String line : lines) {
            String candidate = findPhoneMatch(line);
            if (!candidate.isBlank()) return candidate;
        }
        return "";
    }

    private String findPhoneMatch(String line) {
        Matcher matcher = PHONE.matcher(line);
        while (matcher.find()) {
            String candidate = matcher.group().trim();
            long digits = candidate.chars().filter(Character::isDigit).count();
            if (digits >= 8 && digits <= 15 && !containsDate(candidate)) return candidate;
        }
        return "";
    }

    private String find(Pattern pattern, String text) {
        Matcher matcher = pattern.matcher(text);
        return matcher.find() ? matcher.group().trim() : "";
    }

    private String trimLink(String link) {
        return link == null ? "" : link.replaceAll("[),.;]+$", "");
    }

    private String cleanLine(String line) {
        return line.replaceFirst("^\\s*[•●▪◦*–—-]\\s*", "").trim();
    }

    private String append(String existing, String value) {
        return existing.isBlank() ? value : existing + " " + value;
    }

    private void setIfBlank(ObjectNode target, String field, String value) {
        if (value != null && !value.isBlank() && target.path(field).asText().isBlank()) {
            target.put(field, value.trim());
        }
    }

    private record Heading(String section, String inlineContent) {}

    public record ParsedResume(
            ObjectNode data,
            List<String> warnings,
            List<String> extractedSections,
            List<String> sectionsToReview,
            List<String> extractedFields,
            List<String> fieldsToReview,
            boolean ocrRequired
    ) {}
}
