package com.prepflow.resume;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.prepflow.security.jwt.JwtService;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.UUID;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.isA;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ResumeAuthenticationIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private ObjectMapper mapper;
    @Autowired private UserRepository users;
    @Autowired private ResumeDocumentRepository resumes;

    @Test
    void resumeAnalysisRejectsMissingAndInvalidJwtTokens() throws Exception {
        String path = "/api/resumes/" + UUID.randomUUID() + "/analyze";

        mockMvc.perform(post(path)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetRole\":\"Engineer\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post(path)
                        .header("Authorization", "Bearer not-a-valid-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetRole\":\"Engineer\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void bearerJwtResolvesOwnerForResumeAnalysisAndDoesNotAllowAnotherOwner() throws Exception {
        User owner = saveUser("owner");
        User other = saveUser("other");
        ResumeDocument resume = new ResumeDocument();
        resume.setOwner(owner);
        resume.setName("Owned resume");
        resume.setTemplate("modern");
        resume.setDataJson("""
                {"personalInfo":{"name":"Actual owner","email":"owner@example.test"},"skills":["Java","Spring"],"summary":"Builds backend services.","experience":[],"education":[],"projects":[],"certifications":[],"achievements":[]}
                """);
        resume = resumes.saveAndFlush(resume);
        String path = "/api/resumes/" + resume.getId() + "/analyze";
        String body = "{\"targetRole\":\"Backend Engineer\",\"jobDescription\":\"Java Spring services\"}";
        String ownerToken = jwtService.generateToken(owner.getId(), owner.getEmail());

        mockMvc.perform(get("/api/resumes/" + resume.getId())
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.personalInfo.name").value("Actual owner"));

        mockMvc.perform(post(path)
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.atsScore", isA(Number.class)));

        mockMvc.perform(post(path)
                        .header("Authorization", "Bearer " + jwtService.generateToken(other.getId(), other.getEmail()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isNotFound());
    }

    @Test
    void uploadResponseMapsExtractedPdfDataAsStructuredJson() throws Exception {
        User owner = saveUser("upload");
        String token = jwtService.generateToken(owner.getId(), owner.getEmail());
        byte[] sourcePdf = pdfWithText("Taylor Morgan", "Platform Engineer", "taylor@example.test",
                "WORK HISTORY", "Platform Engineer | Example Labs | 2021 - Present",
                "• Improved deployment reliability", "TECHNICAL SKILLS", "Java, Kubernetes");
        MockMultipartFile file = new MockMultipartFile(
                "file", "candidate.pdf", "application/pdf", sourcePdf);

        MvcResult uploadResult = mockMvc.perform(multipart("/api/resumes/upload")
                        .file(file)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resume.data.personalInfo.name").value("Taylor Morgan"))
                .andExpect(jsonPath("$.resume.data.personalInfo.title").value("Platform Engineer"))
                .andExpect(jsonPath("$.resume.data.experience[0].company").value("Example Labs"))
                .andExpect(jsonPath("$.resume.data.skills[0]").value("Java"))
                .andExpect(jsonPath("$.extractedSections").isArray())
                .andExpect(jsonPath("$.sectionsToReview").isArray())
                .andReturn();
        String resumeId = mapper.readTree(uploadResult.getResponse().getContentAsString())
                .path("resume").path("id").asText();
        String editedData = """
                {
                  "personalInfo":{"name":"Taylor Morgan","title":"Platform Engineer","email":"taylor@example.test","phone":"","location":"","linkedin":"","github":"","website":""},
                  "summary":"Builds reliable cloud platforms.",
                  "education":[],
                  "skills":["Java","Kubernetes","Terraform"],
                  "experience":[{"title":"Platform Engineer","company":"Example Labs","period":"2021 - Present","location":"","bullets":["Improved deployment reliability"]}],
                  "projects":[],
                  "certifications":[],
                  "achievements":[],
                  "unrecognizedContent":[],
                  "sectionLayout":[
                    {"id":"skills","type":"skills","heading":"Technical Expertise","contentKey":"skills","custom":false,"order":0},
                    {"id":"summary","type":"summary","heading":"About Me","contentKey":"summary","custom":false,"order":1},
                    {"id":"custom-publications","type":"custom","heading":"Publications","content":["A research paper"],"custom":true,"order":2}
                  ]
                }
                """;

        mockMvc.perform(put("/api/resumes/" + resumeId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Edited resume\",\"template\":\"tech\",\"data\":" + editedData + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.skills[2]").value("Terraform"))
                .andExpect(jsonPath("$.data.sectionLayout[0].heading").value("Technical Expertise"))
                .andExpect(jsonPath("$.data.sectionLayout[2].content[0]").value("A research paper"));

        mockMvc.perform(get("/api/resumes/" + resumeId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sectionLayout[0].id").value("skills"))
                .andExpect(jsonPath("$.data.sectionLayout[1].heading").value("About Me"))
                .andExpect(jsonPath("$.data.sectionLayout[2].heading").value("Publications"));

        mockMvc.perform(post("/api/resumes/" + resumeId + "/analyze")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetRole\":\"Platform Engineer\",\"jobDescription\":\"Kubernetes Terraform orchestration\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.relevantKeywords", hasItem("kubernetes")))
                .andExpect(jsonPath("$.relevantKeywords", hasItem("terraform")));

        mockMvc.perform(get("/api/resumes/" + resumeId + "/original")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(content().bytes(sourcePdf));
    }

    private User saveUser(String label) {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 10);
        User user = new User();
        user.setName("Resume auth test " + label);
        user.setUsername("resume" + suffix);
        user.setEmail("resume-" + label + "-" + suffix + "@example.test");
        user.setPassword("not-a-real-password");
        return users.saveAndFlush(user);
    }

    private byte[] pdfWithText(String... lines) throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            document.addPage(page);
            try (PDPageContentStream stream = new PDPageContentStream(document, page)) {
                stream.beginText();
                stream.setFont(PDType1Font.HELVETICA, 12);
                stream.newLineAtOffset(50, 740);
                for (String line : lines) {
                    stream.showText(line);
                    stream.newLineAtOffset(0, -18);
                }
                stream.endText();
            }
            document.save(output);
            return output.toByteArray();
        }
    }
}
