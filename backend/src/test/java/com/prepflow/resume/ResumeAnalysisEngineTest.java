package com.prepflow.resume;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ResumeAnalysisEngineTest {
    private final ResumeAnalysisEngine engine = new ResumeAnalysisEngine(new ObjectMapper());

    @Test
    void scoresDifferentResumeContentDifferentlyAndExplainsJobKeywordMatches() throws Exception {
        var empty = new ObjectMapper().readTree("""
                {"personalInfo":{"name":"","email":""},"summary":"","skills":[],"experience":[],"education":[],"projects":[]}
                """);
        var populated = new ObjectMapper().readTree("""
                {
                  "personalInfo":{"name":"Sam Lee","email":"sam@example.com","title":"Java engineer"},
                  "summary":"Java engineer building Spring services.",
                  "skills":["Java","Spring","PostgreSQL"],
                  "experience":[{"title":"Engineer","company":"Example","period":"2022-2025","bullets":["Improved API latency by 35%."]}],
                  "education":[{"degree":"BSc Computer Science","institution":"Example University"}],
                  "projects":[{"title":"Service","bullets":["Built a REST API"]}],
                  "certifications":["Cloud fundamentals"]
                }
                """);

        var emptyResult = engine.analyze(empty, "Backend Engineer", "Java Spring PostgreSQL Kubernetes");
        var populatedResult = engine.analyze(populated, "Backend Engineer", "Java Spring PostgreSQL Kubernetes");

        assertThat(populatedResult.path("atsScore").asInt()).isGreaterThan(emptyResult.path("atsScore").asInt());
        assertThat(populatedResult.path("relevantKeywords").toString()).contains("java", "spring", "postgresql");
        assertThat(populatedResult.path("missingKeywords").toString()).contains("kubernetes");
        assertThat(populatedResult.path("categoryDetails").path("Measurable achievements").path("explanation").asText())
                .contains("numeric outcomes");
        assertThat(populatedResult.path("disclaimer").asText()).contains("not a score from");
    }

    @Test
    void analyzesWithoutAJobDescriptionUsingResumeSignals() throws Exception {
        var resume = new ObjectMapper().readTree("""
                {"personalInfo":{"name":"Sam Lee","title":"Developer"},"summary":"Builds software solutions for customers.","skills":["Java","SQL","Spring","Docker","React"],"experience":[],"education":[],"projects":[]}
                """);

        var result = engine.analyze(resume, "", "");

        assertThat(result.path("categoryScores").path("Keyword relevance").asInt()).isGreaterThan(0);
        assertThat(result.path("missingKeywords")).isEmpty();
        assertThat(result.path("improvements").toString()).contains("job description");
    }
}
