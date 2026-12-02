package com.prepflow.resume;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ResumePdfGeneratorTest {
    @Test
    void keepsAConciseResumeOnOnePage() throws Exception {
        var data = new ObjectMapper().readTree("""
                {
                  "personalInfo":{"name":"Taylor Morgan","title":"Product Designer","email":"taylor@example.test","location":"Toronto"},
                  "summary":"Product designer with eight years of experience building clear, accessible workflows for growing teams.",
                  "experience":[
                    {"title":"Senior Designer","company":"Northstar","period":"2022 - Present","bullets":["Led the redesign of a core workflow, increasing successful task completion.","Partnered with engineering and research to ship accessible product improvements."]},
                    {"title":"Product Designer","company":"Fieldwork","period":"2019 - 2022","bullets":["Designed onboarding and reporting tools used by operations teams."]}
                  ],
                  "education":[
                    {"degree":"BDes, Interaction Design","institution":"University of Toronto","period":"2015 - 2019"},
                    {"degree":"Accessibility Foundations","institution":"Open Learning","period":"2020"}
                  ],
                  "skills":["Product design","Prototyping","Accessibility","Figma","Research"],
                  "projects":[{"title":"Open Data Toolkit","period":"2023","description":"A practical toolkit for community researchers.","technologies":["Figma","React"],"bullets":["Created reusable data exploration patterns."]}],
                  "certifications":["Certified Accessibility Specialist"],
                  "achievements":["Published an open design system adopted by three partner teams"]
                }
                """);

        byte[] pdf = new ResumePdfGenerator().generate(data, "modern", "Taylor Morgan");
        try (PDDocument document = PDDocument.load(pdf)) {
            assertThat(document.getNumberOfPages())
                    .withFailMessage(new PDFTextStripper().getText(document))
                    .isEqualTo(1);
            String extracted = new PDFTextStripper().getText(document);
            assertThat(extracted).contains("Taylor Morgan", "Senior Designer", "University of Toronto",
                    "Open Data Toolkit", "Certified Accessibility Specialist");
        }
    }

    @Test
    void createsReadableMultiPagePdfFromLatestResumeContent() throws Exception {
        var data = new ObjectMapper().readTree("""
                {
                  "personalInfo":{"name":"Jordan Taylor","title":"Engineer","email":"jordan@example.com"},
                  "summary":"Current edited summary.",
                  "experience":[{"title":"Developer","company":"Example","period":"2024-present","bullets":[
                    "Current edited result with 42 measurable outcomes."
                  ]}],
                  "education":[],"skills":["Java"],"projects":[],"certifications":[],"achievements":[]
                }
                """);

        for (int i = 0; i < 80; i++) {
            ((com.fasterxml.jackson.databind.node.ArrayNode) data.path("experience").get(0).path("bullets"))
                    .add("Page break content " + i + " — delivered practical improvements across multiple customer services.");
        }
        byte[] pdf = new ResumePdfGenerator().generate(data, "tech", "Jordan Taylor");
        try (PDDocument document = PDDocument.load(pdf)) {
            String extracted = new PDFTextStripper().getText(document);
            assertThat(document.getNumberOfPages()).isGreaterThan(1);
            assertThat(extracted).contains("Jordan Taylor", "PROFESSIONAL SUMMARY", "Current edited summary", "Page break content 79");
            for (int page = 1; page <= document.getNumberOfPages(); page++) {
                PDFTextStripper pageStripper = new PDFTextStripper();
                pageStripper.setStartPage(page);
                pageStripper.setEndPage(page);
                assertThat(pageStripper.getText(document)).contains("Jordan Taylor");
            }
        }
    }

    @Test
    void paginatesLongProjectsAndMultipleEntriesWithoutDroppingContent() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        ObjectNode data = mapper.createObjectNode();
        data.putObject("personalInfo")
                .put("name", "Taylor Morgan")
                .put("title", "Senior Platform Engineer")
                .put("email", "taylor@example.test");
        data.put("summary", "Platform engineer focused on dependable services and practical automation.");

        var experience = data.putArray("experience");
        for (int index = 1; index <= 3; index++) {
            var entry = experience.addObject();
            entry.put("title", "Platform Engineer " + index);
            entry.put("company", "Northstar Systems");
            entry.put("period", "202" + index + " - Present");
            var bullets = entry.putArray("bullets");
            bullets.add("Improved deployment reliability by standardizing service health checks across production environments.");
            bullets.add("Coordinated incident reviews and delivered resilient infrastructure changes with measurable outcomes.");
            bullets.add("Built automation that reduced recurring operational work for product engineering teams.");
        }

        var education = data.putArray("education");
        for (int index = 1; index <= 3; index++) {
            education.addObject()
                    .put("degree", "Computer Science, program " + index)
                    .put("institution", "University " + index)
                    .put("period", "201" + index + " - 201" + (index + 4));
        }
        data.putArray("skills").add("Java").add("PostgreSQL").add("Cloud infrastructure").add("Testing");

        var projects = data.putArray("projects");
        String longDescription = "Designed and delivered a production platform with resilient deployment, observability, and access controls. "
                .repeat(30);
        for (int index = 1; index <= 2; index++) {
            projects.addObject()
                    .put("title", "Service Reliability Initiative " + index)
                    .put("period", "202" + index)
                    .put("description", longDescription)
                    .putArray("bullets")
                    .add("Final project validation outcome " + index + ": completed load, recovery, and access-control checks.");
        }
        data.putArray("certifications").add("Cloud Architecture Professional");
        data.putArray("achievements").add("Recognized for improving reliability across multiple services");
        var sectionLayout = data.putArray("sectionLayout");
        sectionLayout.addObject().put("id", "experience").put("type", "experience")
                .put("heading", "Work History").put("order", 0).put("custom", false);
        var customSection = sectionLayout.addObject();
        customSection.put("id", "custom-publications");
        customSection.put("type", "custom");
        customSection.put("heading", "Publications");
        customSection.put("order", 1);
        customSection.put("custom", true);
        customSection.putArray("content").add("Operational resilience field guide");

        byte[] pdf = new ResumePdfGenerator().generate(data, "creative", "Taylor Morgan");
        try (PDDocument document = PDDocument.load(pdf)) {
            assertThat(document.getNumberOfPages()).isGreaterThan(1);
            for (int page = 1; page <= document.getNumberOfPages(); page++) {
                PDFTextStripper pageStripper = new PDFTextStripper();
                pageStripper.setStartPage(page);
                pageStripper.setEndPage(page);
                String pageText = pageStripper.getText(document).trim();
                assertThat(pageText).contains("Taylor Morgan");
                assertThat(pageText).isNotBlank();
                assertThat(pageText).doesNotMatch("(?s).*(WORK HISTORY|EDUCATION|PROJECTS|PUBLICATIONS)\\s*$");
            }
            String extracted = new PDFTextStripper().getText(document);
            assertThat(extracted).contains("Final project validation outcome 2",
                    "Operational resilience field guide", "University 3");
        }
    }

    @Test
    void respectsCustomizedSectionOrderHeadingsAndCustomContent() throws Exception {
        var data = new ObjectMapper().readTree("""
                {
                  "summary":"About the candidate.",
                  "skills":["Java","Spring"],
                  "sectionLayout":[
                    {"id":"skills","type":"skills","heading":"Technical Expertise","order":0,"custom":false},
                    {"id":"summary","type":"summary","heading":"About Me","order":1,"custom":false},
                    {"id":"custom-publications","type":"custom","heading":"Publications","content":["A research paper","An industry article"],"order":2,"custom":true},
                    {"id":"custom-hidden","type":"custom","heading":"Private Notes","content":["Do not export this text"],"order":3,"custom":true,"hidden":true}
                  ]
                }
                """);

        byte[] pdf = new ResumePdfGenerator().generate(data, "modern", "Candidate");
        byte[] professionalPdf = new ResumePdfGenerator().generate(data, "professional", "Candidate");
        assertThat(professionalPdf).isNotEqualTo(pdf);
        try (PDDocument document = PDDocument.load(pdf)) {
            String extracted = new PDFTextStripper().getText(document);
            assertThat(extracted).contains("TECHNICAL EXPERTISE", "ABOUT ME", "PUBLICATIONS",
                    "Java", "Spring", "About the candidate.", "A research paper", "An industry article");
            assertThat(extracted.indexOf("TECHNICAL EXPERTISE"))
                    .isLessThan(extracted.indexOf("ABOUT ME"))
                    .isLessThan(extracted.indexOf("PUBLICATIONS"));
            assertThat(extracted).doesNotContain("PROFESSIONAL SUMMARY", "PRIVATE NOTES", "Do not export this text");
        }
    }

    @Test
    void startsLaterSectionsInAvailableSpaceAndUsesCompactContinuationHeader() throws Exception {
        ObjectNode data = new ObjectMapper().createObjectNode();
        data.putObject("personalInfo")
                .put("name", "Taylor Morgan")
                .put("title", "Header-only Product Designer")
                .put("email", "taylor@example.test");
        data.put("summary", "A product designer with a record of building accessible, useful workflows for teams.");
        data.putArray("education").addObject()
                .put("degree", "Bachelor of Design")
                .put("institution", "University of Victoria")
                .put("period", "2018 - 2022");
        data.putArray("skills").add("Product design").add("Accessibility").add("Research");
        var projects = data.putArray("projects");
        projects.addObject().put("title", "First Project").put("description", "A short project entry that should fit in the remaining page space.");
        String description = "Designed and delivered a clear workflow for research teams, including accessible review and reporting tools. ".repeat(2);
        for (int index = 2; index <= 8; index++) {
            projects.addObject().put("title", "Project " + index).put("description", description);
        }
        data.putArray("achievements").add("A final achievement that follows the projects section.");
        var layout = data.putArray("sectionLayout");
        layout.addObject().put("id", "summary").put("type", "summary").put("heading", "About Me").put("order", 0);
        layout.addObject().put("id", "education").put("type", "education").put("heading", "Academic Background").put("order", 1);
        layout.addObject().put("id", "skills").put("type", "skills").put("heading", "Technical Expertise").put("order", 2);
        layout.addObject().put("id", "projects").put("type", "projects").put("heading", "Selected Projects").put("order", 3);
        layout.addObject().put("id", "achievements").put("type", "achievements").put("heading", "Highlights").put("order", 4);

        byte[] pdf = new ResumePdfGenerator().generate(data, "professional", "Taylor Morgan");
        try (PDDocument document = PDDocument.load(pdf)) {
            assertThat(document.getNumberOfPages()).isGreaterThan(1);
            PDFTextStripper firstPage = new PDFTextStripper();
            firstPage.setStartPage(1);
            firstPage.setEndPage(1);
            String firstText = firstPage.getText(document);
            assertThat(firstText).contains("SELECTED PROJECTS", "First Project");
            assertThat(firstText).contains("Bachelor of Design", "University of Victoria", "2018 - 2022");

            PDFTextStripper secondPage = new PDFTextStripper();
            secondPage.setStartPage(2);
            secondPage.setEndPage(2);
            String secondText = secondPage.getText(document);
            assertThat(secondText).contains("Taylor Morgan");
            assertThat(secondText).doesNotContain("Header-only Product Designer", "taylor@example.test");
            assertThat(new PDFTextStripper().getText(document))
                    .contains("Project 8", "A final achievement that follows the projects section.");
        }
    }

}
