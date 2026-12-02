package com.prepflow.resume;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
public class ResumeAnalysisEngine {
    private static final Set<String> STOP_WORDS = Set.of(
            "the", "and", "for", "with", "you", "your", "our", "are", "this", "that", "from",
            "will", "have", "has", "was", "were", "who", "what", "how", "all", "any", "can",
            "not", "but", "job", "role", "work", "years", "year", "ability", "strong", "good",
            "using", "use", "team", "including", "required", "requirements", "preferred"
    );
    private static final Pattern METRIC = Pattern.compile("\\b\\d+(?:\\.\\d+)?\\s*(?:%|percent|x|k|m|\\+|users|customers|requests|days|hours)?\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern TECH = Pattern.compile(
            "(?i)\\b(java|javascript|typescript|python|c\\+\\+|c#|go|rust|kotlin|swift|react|angular|vue|node(?:\\.js)?|spring|sql|postgres(?:ql)?|mysql|mongodb|redis|aws|azure|gcp|docker|kubernetes|terraform|git|ci/cd|rest|graphql|html|css|machine learning|data science|linux)\\b"
    );

    private final ObjectMapper mapper;

    public ResumeAnalysisEngine(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    public ObjectNode analyze(JsonNode data, String targetRole, String jobDescription) {
        JsonNode personal = data.path("personalInfo");
        String text = data.toString().toLowerCase(Locale.ROOT);
        List<String> skills = strings(data.path("skills"));
        List<JsonNode> experience = nodes(data.path("experience"));
        List<JsonNode> education = nodes(data.path("education"));
        List<JsonNode> projects = nodes(data.path("projects"));
        List<String> achievements = strings(data.path("achievements"));
        boolean hasJobDescription = jobDescription != null && !jobDescription.isBlank();
        boolean hasTarget = hasJobDescription || (targetRole != null && !targetRole.isBlank());
        Set<String> jobTerms = hasTarget ? keywords(safe(jobDescription) + " " + safe(targetRole)) : Set.of();
        List<String> relevant = new ArrayList<>();
        List<String> missing = new ArrayList<>();
        for (String term : jobTerms) {
            if (text.contains(term)) relevant.add(term);
            else missing.add(term);
        }

        int formatting = score(
                (value(personal, "name").isBlank() ? 0 : 20) +
                (value(personal, "email").matches("(?i)[^@\\s]+@[^@\\s]+\\.[^@\\s]+") ? 20 : 0) +
                (value(personal, "phone").isBlank() ? 0 : 10) +
                (value(personal, "title").isBlank() ? 0 : 10) +
                (sectionCount(data) * 8) +
                (hasBullets(data) ? 8 : 0)
        );
        int keywordScore = hasTarget
                ? (jobTerms.isEmpty() ? 0 : (int) Math.round(100.0 * relevant.size() / jobTerms.size()))
                : score((skills.size() >= 5 ? 45 : skills.size() * 9) +
                    (value(data, "summary").length() >= 80 ? 25 : value(data, "summary").isBlank() ? 0 : 10) +
                    (value(personal, "title").isBlank() ? 0 : 15) +
                    (text.matches("(?s).*\\b(?:developed|built|managed|led|designed|implemented|improved)\\b.*") ? 15 : 0));
        int technical = score(Math.min(60, skills.size() * 10) + (count(TECH, text) > 0 ? 25 : 0) + (projects.isEmpty() ? 0 : 15));
        int work = score(Math.min(45, experience.size() * 25) +
                Math.min(35, bulletCount(experience) * 9) +
                (text.matches("(?s).*\\b(?:19|20)\\d{2}\\b.*") && !experience.isEmpty() ? 20 : 0));
        int educationScore = score(Math.min(60, education.size() * 40) +
                (hasField(education, "institution") ? 20 : 0) +
                (hasField(education, "degree") ? 20 : 0));
        int achievementScore = score(Math.min(50, (achievements.size() + metricBulletCount(data)) * 18) +
                (METRIC.matcher(text).find() ? 32 : 0));
        int completeness = (int) Math.round(100.0 * sectionCount(data) / 7.0);
        Map<String, Integer> scores = new LinkedHashMap<>();
        scores.put("Formatting", formatting);
        scores.put("Keyword relevance", keywordScore);
        scores.put("Technical skills", technical);
        scores.put("Work experience", work);
        scores.put("Education", educationScore);
        scores.put("Measurable achievements", achievementScore);
        scores.put("Section completeness", score(completeness));
        int overall = (int) Math.round(scores.values().stream().mapToInt(Integer::intValue).average().orElse(0));

        List<String> strengths = new ArrayList<>();
        List<String> improvements = new ArrayList<>();
        if (value(personal, "name").isBlank() || value(personal, "email").isBlank()) improvements.add("Add your name and a valid email address to the contact header.");
        if (!skills.isEmpty()) strengths.add("Lists " + skills.size() + " skills; technical-skills score is " + technical + "/100.");
        else improvements.add("Add a Skills section with tools and technologies you can use.");
        if (!experience.isEmpty()) strengths.add("Includes " + experience.size() + " work experience entr" + (experience.size() == 1 ? "y" : "ies") + ".");
        else improvements.add("Add relevant work experience, internships, or practical experience.");
        if (!education.isEmpty()) strengths.add("Includes education history.");
        else improvements.add("Add at least one education entry.");
        if (METRIC.matcher(text).find()) strengths.add("Includes measurable figures that make impact easier to assess.");
        else improvements.add("Add outcomes with numbers, such as time saved, scale, or percentage change.");
        if (hasJobDescription) {
            strengths.add(relevant.size() + " of " + jobTerms.size() + " selected job-description keywords appear in the resume.");
            if (!missing.isEmpty()) improvements.add("Where accurate, reflect missing job terms: " + String.join(", ", missing.subList(0, Math.min(8, missing.size()))) + ".");
        } else {
            improvements.add("Add a target job description for a role-specific keyword comparison.");
        }
        if (value(data, "summary").isBlank()) improvements.add("Add a concise professional summary tailored to your target role.");
        if (projects.isEmpty()) improvements.add("Add relevant projects if they demonstrate skills not covered by your experience.");

        ObjectNode result = mapper.createObjectNode();
        result.put("atsScore", overall);
        result.put("matchStatus", hasJobDescription ? "Job description comparison" : hasTarget ? "Target role comparison" : "General resume review");
        result.put("scoreExplanation", "The overall score is the unweighted average of the seven displayed category scores.");
        result.set("categoryScores", mapper.valueToTree(scores));
        ObjectNode details = result.putObject("categoryDetails");
        for (Map.Entry<String, Integer> entry : scores.entrySet()) {
            ObjectNode detail = details.putObject(entry.getKey());
            detail.put("score", entry.getValue());
            detail.put("explanation", explanation(entry.getKey(), hasJobDescription, hasTarget));
        }
        result.set("strengths", mapper.valueToTree(strengths));
        result.set("improvements", mapper.valueToTree(improvements));
        result.set("relevantKeywords", mapper.valueToTree(relevant));
        result.set("missingKeywords", mapper.valueToTree(missing));
        result.put("targetRole", safe(targetRole));
        result.put("analyzedAt", Instant.now().toString());
        result.put("disclaimer", "Rule-based guidance from your resume content; this is not a score from or guarantee of any ATS platform.");
        return result;
    }

    private int sectionCount(JsonNode data) {
        int count = 0;
        if (!value(data.path("personalInfo"), "name").isBlank()) count++;
        if (!value(data, "summary").isBlank()) count++;
        if (!strings(data.path("skills")).isEmpty()) count++;
        if (!nodes(data.path("experience")).isEmpty()) count++;
        if (!nodes(data.path("education")).isEmpty()) count++;
        if (!nodes(data.path("projects")).isEmpty()) count++;
        if (!strings(data.path("certifications")).isEmpty() || !strings(data.path("achievements")).isEmpty()) count++;
        return count;
    }

    private boolean hasBullets(JsonNode data) {
        return bulletCount(nodes(data.path("experience"))) + bulletCount(nodes(data.path("projects"))) > 0;
    }

    private int metricBulletCount(JsonNode data) {
        return bulletCount(nodes(data.path("experience"))) + bulletCount(nodes(data.path("projects")));
    }

    private int bulletCount(List<JsonNode> items) {
        int count = 0;
        for (JsonNode item : items) {
            JsonNode bullets = item.path("bullets");
            if (bullets.isArray()) for (JsonNode bullet : bullets) if (METRIC.matcher(bullet.asText()).find()) count++;
        }
        return count;
    }

    private boolean hasField(List<JsonNode> items, String field) {
        return items.stream().anyMatch(item -> !value(item, field).isBlank());
    }

    private int count(Pattern pattern, String text) {
        var matcher = pattern.matcher(text);
        int matches = 0;
        while (matcher.find()) matches++;
        return matches;
    }

    private Set<String> keywords(String text) {
        Set<String> terms = new LinkedHashSet<>();
        for (String token : text.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9+#./-]", " ").split("\\s+")) {
            String cleaned = token.replaceAll("^[./-]+|[./-]+$", "");
            if (cleaned.length() > 2 && !STOP_WORDS.contains(cleaned)) terms.add(cleaned);
            if (terms.size() == 80) break;
        }
        return terms;
    }

    private int score(int value) {
        return Math.max(0, Math.min(100, value));
    }

    private String explanation(String category, boolean hasJobDescription, boolean hasTarget) {
        return switch (category) {
            case "Formatting" -> "Based on name, email, contact details, title, populated sections, and bullet structure.";
            case "Keyword relevance" -> hasJobDescription
                    ? "Percentage of distinct job-description and target-role terms found in the current resume text."
                    : hasTarget
                    ? "Percentage of distinct target-role terms found in the current resume text."
                    : "Based on skill count, summary length, target title, and action verbs; add a job description for a direct comparison.";
            case "Technical skills" -> "Based on listed skills, detected technical terms, and project presence.";
            case "Work experience" -> "Based on experience entries, bullet detail, and date evidence.";
            case "Education" -> "Based on education entries and whether degree/institution fields are filled.";
            case "Measurable achievements" -> "Based on numeric outcomes and metrics in achievements and experience/project bullets.";
            default -> "Share of the seven core content areas populated: contact, summary, skills, experience, education, projects, and certifications/achievements.";
        };
    }

    private String value(JsonNode node, String field) {
        return node.path(field).asText("").trim();
    }

    private String safe(String value) {
        return value == null ? "" : value.trim();
    }

    private List<String> strings(JsonNode node) {
        List<String> values = new ArrayList<>();
        if (node.isArray()) node.forEach(value -> {
            String text = value.isTextual() ? value.asText().trim() : value.path("name").asText("").trim();
            if (!text.isBlank()) values.add(text);
        });
        return values;
    }

    private List<JsonNode> nodes(JsonNode node) {
        List<JsonNode> values = new ArrayList<>();
        if (node.isArray()) node.forEach(values::add);
        return values;
    }
}
