package com.prepflow.resume;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.prepflow.ai.GeminiAiService;
import com.prepflow.common.ResourceNotFoundException;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import java.io.ByteArrayOutputStream;
import java.util.Optional;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ResumeServiceTest {
    @Mock private ResumeDocumentRepository resumes;
    @Mock private UserRepository users;
    @Mock private GeminiAiService gemini;
    private ResumeService service;

    @BeforeEach
    void setUp() {
        ObjectMapper mapper = new ObjectMapper();
        service = new ResumeService(resumes, users, mapper, new ResumeParser(mapper),
                new ResumeAnalysisEngine(mapper), new ResumePdfGenerator(), gemini);
    }

    @Test
    void uploadsRealPdfExtractsContentAndKeepsOriginalBytes() throws Exception {
        byte[] sourcePdf = pdfWithText(
                "Casey Morgan",
                "Software Engineer",
                "casey@example.com | +1 415 555 0142",
                "San Francisco, CA",
                "EXPERIENCE",
                "Software Engineer | Northwind Labs | 2022 - Present",
                "• Improved API response times by 30%",
                "SKILLS",
                "Java, Spring"
        );
        when(users.findById("user-1")).thenReturn(Optional.of(new User()));
        when(resumes.save(any(ResumeDocument.class))).thenAnswer(invocation -> invocation.getArgument(0));
        MockMultipartFile file = new MockMultipartFile("file", "casey-resume.pdf", "application/pdf", sourcePdf);

        ResumeService.UploadResult result = service.upload("user-1", file);

        assertThat(result.resume().data().path("personalInfo").path("name").asText()).isEqualTo("Casey Morgan");
        assertThat(result.resume().data().path("personalInfo").path("title").asText()).isEqualTo("Software Engineer");
        assertThat(result.resume().data().path("personalInfo").path("email").asText()).isEqualTo("casey@example.com");
        assertThat(result.resume().data().path("personalInfo").path("phone").asText()).contains("415");
        assertThat(result.resume().data().path("personalInfo").path("location").asText()).isEqualTo("San Francisco, CA");
        assertThat(result.resume().data().path("skills").toString()).contains("Java", "Spring");
        assertThat(result.resume().data().path("experience").toString()).contains("Northwind Labs", "30%");
        assertThat(result.extraction().extractedSections()).contains("Personal information", "Work experience", "Skills");
        assertThat(result.extraction().sectionsToReview()).contains("Education", "Projects");
        assertThat(result.extraction().extractedFields()).contains("Full name", "Professional title", "Email", "Phone");
        ArgumentCaptor<ResumeDocument> saved = ArgumentCaptor.forClass(ResumeDocument.class);
        verify(resumes).save(saved.capture());
        assertThat(saved.getValue().getOriginalPdf()).containsExactly(sourcePdf);
        assertThat(saved.getValue().getOriginalFileName()).isEqualTo("casey-resume.pdf");
    }

    @Test
    void rejectsNonPdfContentEvenWhenFileNameUsesPdfExtension() {
        MockMultipartFile file = new MockMultipartFile("file", "fake.pdf", "application/pdf", "not a pdf".getBytes());

        assertThatThrownBy(() -> service.upload("user-1", file))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("not a valid PDF");
    }

    @Test
    void doesNotReturnAnotherUsersResume() {
        ResumeDocument privateResume = new ResumeDocument();
        privateResume.setName("Private");
        privateResume.setDataJson("{\"personalInfo\":{\"name\":\"Owner\"}}");
        when(resumes.findByIdAndOwner_Id("private-id", "owner-1")).thenReturn(Optional.of(privateResume));
        when(resumes.findByIdAndOwner_Id("private-id", "owner-2")).thenReturn(Optional.empty());

        assertThat(service.get("owner-1", "private-id").name()).isEqualTo("Private");
        assertThatThrownBy(() -> service.get("owner-2", "private-id"))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Resume not found.");
    }

    @Test
    void analysisIsSavedAgainstTheAuthenticatedOwnersResume() throws Exception {
        ResumeDocument resume = new ResumeDocument();
        resume.setName("Owned");
        resume.setTemplate("modern");
        resume.setDataJson("{\"personalInfo\":{\"name\":\"Sam\"},\"skills\":[\"Java\"]}");
        when(resumes.findByIdAndOwner_Id("resume-1", "owner-1")).thenReturn(Optional.of(resume));
        when(resumes.save(any(ResumeDocument.class))).thenAnswer(invocation -> invocation.getArgument(0));
        var data = new ObjectMapper().readTree("""
                {"personalInfo":{"name":"Client supplied value"},"skills":[],"experience":[],"education":[],"projects":[]}
                """);

        var analysis = service.analyze("owner-1", "resume-1", data, "Developer", "");

        assertThat(analysis.path("categoryScores").path("Technical skills").asInt()).isGreaterThan(0);
        assertThat(analysis.path("improvements").toString()).doesNotContain("Add a Skills section");
        assertThat(resume.getAnalysisJson()).contains("Technical skills");
        assertThat(resume.getAnalysisAt()).isNotNull();
    }

    @Test
    void createsUpdatesRenamesAndDeletesOnlyTheRequestedResume() throws Exception {
        User owner = new User();
        when(users.findById("owner-1")).thenReturn(Optional.of(owner));
        when(resumes.save(any(ResumeDocument.class))).thenAnswer(invocation -> {
            ResumeDocument saved = invocation.getArgument(0);
            if (saved.getId() == null) ReflectionTestUtils.setField(saved, "id", "resume-1");
            return saved;
        });
        var initialData = new ObjectMapper().readTree("""
                {"personalInfo":{"name":"Sam"},"skills":["Java"]}
                """);

        ResumeResponse created = service.create("owner-1", "Sam's resume", "modern", initialData);
        assertThat(created.id()).isEqualTo("resume-1");
        assertThat(created.name()).isEqualTo("Sam's resume");

        ResumeDocument stored = new ResumeDocument();
        ReflectionTestUtils.setField(stored, "id", "resume-1");
        stored.setOwner(owner);
        stored.setName("Sam's resume");
        stored.setTemplate("modern");
        stored.setDataJson(initialData.toString());
        when(resumes.findByIdAndOwner_Id("resume-1", "owner-1")).thenReturn(Optional.of(stored));

        var updatedData = new ObjectMapper().readTree("""
                {"personalInfo":{"name":"Sam Lee"},"skills":["Java","Spring"]}
                """);
        ResumeResponse updated = service.update("owner-1", "resume-1", "Backend profile", "tech", updatedData);
        assertThat(updated.name()).isEqualTo("Backend profile");
        assertThat(updated.template()).isEqualTo("tech");
        assertThat(updated.data().path("personalInfo").path("name").asText()).isEqualTo("Sam Lee");

        service.delete("owner-1", "resume-1");
        verify(resumes).delete(stored);
    }

    @Test
    void generatesCoverLettersThroughTheConfiguredAiService() throws Exception {
        var data = new ObjectMapper().readTree("""
                {"personalInfo":{"name":"Jordan"},"skills":["Java"],"experience":[]}
                """);
        when(gemini.generate(anyString(), anyString())).thenReturn("Dear hiring team,\nJordan.");

        String content = service.generateCoverLetter(data, "Engineer", "Example Co", "confident", "Java required");

        assertThat(content).contains("Jordan");
        var prompt = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(gemini).generate(anyString(), prompt.capture());
        assertThat(prompt.getValue()).contains("Example Co", "Java required", "Candidate resume data");
    }

    private byte[] pdfWithText(String... lines) throws Exception {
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
