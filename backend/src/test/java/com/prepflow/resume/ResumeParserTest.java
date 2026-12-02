package com.prepflow.resume;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ResumeParserTest {
    private final ResumeParser parser = new ResumeParser(new ObjectMapper());

    @Test
    void extractsCommonResumeSectionsAndReportsMissingInformation() {
        var result = parser.parse("""
                Jamie Rivera
                Software Engineer
                jamie@example.com | +1 555 123 4567
                SUMMARY
                Software engineer building dependable services.
                SKILLS
                Java, Spring, PostgreSQL
                EXPERIENCE
                Backend Engineer | Acme | 2022 - 2025
                • Reduced processing time by 30%
                EDUCATION
                BSc Computer Science | North University | 2018 - 2022
                CERTIFICATIONS
                Cloud Practitioner
                ACHIEVEMENTS
                Dean's list
                """);

        assertThat(result.data().path("personalInfo").path("name").asText()).isEqualTo("Jamie Rivera");
        assertThat(result.data().path("personalInfo").path("email").asText()).isEqualTo("jamie@example.com");
        assertThat(result.data().path("summary").asText()).contains("dependable services");
        assertThat(result.data().path("skills").toString()).contains("Spring", "PostgreSQL");
        assertThat(result.data().path("experience").toString()).contains("Acme", "30%");
        assertThat(result.data().path("education").toString()).contains("North University");
        assertThat(result.data().path("certifications").toString()).contains("Cloud Practitioner");
        assertThat(result.data().path("achievements").toString()).contains("Dean");
        assertThat(result.extractedSections()).contains(
                "Personal information", "Professional summary", "Education", "Skills",
                "Work experience", "Certifications", "Achievements");
        assertThat(result.sectionsToReview()).contains("Projects");
    }

    @Test
    void extractsContactAndSectionsAcrossAlternateHeadingsAndSectionOrder() {
        var result = parser.parse("""
                Morgan Lee
                Senior Software Engineer
                San Francisco, CA
                morgan@example.com | +1 415 555 0198
                linkedin.com/in/morganlee
                github.com/morganlee
                CAREER PROFILE:
                Builds reliable services and leads platform improvements.
                CERTIFICATIONS & LICENSES
                Cloud Practitioner
                EDUCATIONAL BACKGROUND
                B.S. Computer Science
                Example University
                2017 - 2021
                CORE COMPETENCIES
                Java, Spring Boot; PostgreSQL
                SELECTED PROJECTS
                Inventory Platform | 2024
                Technologies: Java, PostgreSQL
                • Built inventory APIs for multiple teams.
                WORK HISTORY
                Senior Software Engineer at Northwind Labs (2021 - Present)
                • Improved service latency by 35%.
                Owned the release process and production support.
                """);

        var personal = result.data().path("personalInfo");
        assertThat(personal.path("name").asText()).isEqualTo("Morgan Lee");
        assertThat(personal.path("title").asText()).isEqualTo("Senior Software Engineer");
        assertThat(personal.path("email").asText()).isEqualTo("morgan@example.com");
        assertThat(personal.path("phone").asText()).contains("415");
        assertThat(personal.path("location").asText()).isEqualTo("San Francisco, CA");
        assertThat(personal.path("linkedin").asText()).contains("linkedin.com/in/morganlee");
        assertThat(personal.path("github").asText()).contains("github.com/morganlee");
        assertThat(result.data().path("summary").asText()).contains("leads platform improvements");
        assertThat(result.data().path("education").get(0).path("degree").asText()).contains("B.S.");
        assertThat(result.data().path("education").get(0).path("institution").asText()).contains("University");
        assertThat(result.data().path("skills").toString()).contains("Java", "PostgreSQL");
        assertThat(result.data().path("experience").get(0).path("company").asText()).contains("Northwind Labs");
        assertThat(result.data().path("experience").get(0).path("bullets").toString())
                .contains("35%", "release process");
        assertThat(result.data().path("projects").get(0).path("title").asText()).isEqualTo("Inventory Platform");
        assertThat(result.data().path("projects").get(0).path("technologies").toString())
                .contains("Java", "PostgreSQL");
        assertThat(result.data().path("certifications").toString()).contains("Cloud Practitioner");
        assertThat(result.fieldsToReview()).isEmpty();
    }

    @Test
    void preservesUnrecognizedContentAndReportsMissingSectionsForReview() {
        var result = parser.parse("""
                Jordan Park
                jordan@example.com
                PUBLICATIONS:
                Published research on distributed systems.
                """);

        assertThat(result.data().path("unrecognizedContent").toString())
                .contains("PUBLICATIONS", "distributed systems");
        assertThat(result.sectionsToReview()).contains(
                "Education", "Skills", "Work experience", "Projects", "Certifications", "Achievements");
        assertThat(result.fieldsToReview()).contains("Professional title", "Phone", "Location");
    }

    @Test
    void reportsScannedDocumentsWithoutCreatingDemoContent() {
        var result = parser.parse(" \n ");

        assertThat(result.data().path("personalInfo").path("name").asText()).isEmpty();
        assertThat(result.data().path("experience")).isEmpty();
        assertThat(result.ocrRequired()).isTrue();
        assertThat(result.warnings()).anyMatch(message -> message.contains("OCR has not been performed"));
    }

    @Test
    void preservesIntroSummaryInsteadOfMistakingNarrativeForProfessionalTitle() {
        var result = parser.parse("""
                Jamie Rivera
                Software developer building reliable products and improving how teams work.
                jamie@example.com
                """);

        assertThat(result.data().path("personalInfo").path("name").asText()).isEqualTo("Jamie Rivera");
        assertThat(result.data().path("personalInfo").path("title").asText()).isEmpty();
        assertThat(result.data().path("summary").asText())
                .isEqualTo("Software developer building reliable products and improving how teams work.");
        assertThat(result.fieldsToReview()).contains("Professional title");
    }

    @Test
    void parsesEducationFieldsWithoutMixingDatesAndFlagsAmbiguousEntriesForReview() {
        var result = parser.parse("""
                Jamie Rivera
                EDUCATION
                BSc Computer Science | North University | Apr/2018 - Apr/2022
                Certificate | City College | 2020
                Premier Vidyaa Vikash Matric Higher Secondary School
                """);

        var education = result.data().path("education");
        assertThat(education.get(0).path("degree").asText()).isEqualTo("BSc Computer Science");
        assertThat(education.get(0).path("institution").asText()).isEqualTo("North University");
        assertThat(education.get(0).path("period").asText()).isEqualTo("Apr/2018 - Apr/2022");
        assertThat(education.get(0).path("score").asText()).isEmpty();
        assertThat(education.get(1).path("degree").asText()).isEqualTo("Certificate");
        assertThat(education.get(1).path("institution").asText()).isEqualTo("City College");
        assertThat(education.get(1).path("period").asText()).isEqualTo("2020");
        assertThat(education.get(1).path("score").asText()).isEmpty();
        assertThat(education.get(2).path("degree").asText()).isEmpty();
        assertThat(education.get(2).path("institution").asText())
                .isEqualTo("Premier Vidyaa Vikash Matric Higher Secondary School");
        assertThat(result.sectionsToReview()).contains("Education");
        assertThat(result.warnings()).anyMatch(message -> message.contains("Education requires manual review"));
    }
}
