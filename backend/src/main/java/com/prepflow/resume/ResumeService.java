package com.prepflow.resume;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.prepflow.ai.GeminiAiService;
import com.prepflow.common.ResourceNotFoundException;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ResumeService {
    private static final long MAX_PDF_SIZE = 10L * 1024 * 1024;
    private static final Set<String> TEMPLATES = Set.of("modern", "minimal", "professional", "creative", "tech", "elegant");

    private final ResumeDocumentRepository resumes;
    private final UserRepository users;
    private final ObjectMapper mapper;
    private final ResumeParser parser;
    private final ResumeAnalysisEngine analysisEngine;
    private final ResumePdfGenerator pdfGenerator;
    private final GeminiAiService gemini;

    public ResumeService(
            ResumeDocumentRepository resumes,
            UserRepository users,
            ObjectMapper mapper,
            ResumeParser parser,
            ResumeAnalysisEngine analysisEngine,
            ResumePdfGenerator pdfGenerator,
            GeminiAiService gemini
    ) {
        this.resumes = resumes;
        this.users = users;
        this.mapper = mapper;
        this.parser = parser;
        this.analysisEngine = analysisEngine;
        this.pdfGenerator = pdfGenerator;
        this.gemini = gemini;
    }

    @Transactional(readOnly = true)
    public List<ResumeResponse> list(String ownerId) {
        return resumes.findAllByOwner_IdOrderByUpdatedAtDesc(ownerId).stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public ResumeResponse get(String ownerId, String id) {
        return response(owned(ownerId, id));
    }

    @Transactional
    public ResumeResponse create(String ownerId, String name, String template, JsonNode data) {
        ResumeDocument resume = new ResumeDocument();
        resume.setOwner(user(ownerId));
        resume.setName(cleanName(name));
        resume.setTemplate(cleanTemplate(template));
        resume.setDataJson(serializeData(data));
        return response(resumes.save(resume));
    }

    @Transactional
    public ResumeResponse update(String ownerId, String id, String name, String template, JsonNode data) {
        ResumeDocument resume = owned(ownerId, id);
        if (name != null) resume.setName(cleanName(name));
        if (template != null) resume.setTemplate(cleanTemplate(template));
        if (data != null) {
            resume.setDataJson(serializeData(data));
            resume.setAnalysisJson(null);
            resume.setAnalysisAt(null);
        }
        return response(resumes.save(resume));
    }

    @Transactional
    public void delete(String ownerId, String id) {
        resumes.delete(owned(ownerId, id));
    }

    @Transactional
    public ResumeResponse duplicate(String ownerId, String id) {
        ResumeDocument source = owned(ownerId, id);
        ResumeDocument copy = new ResumeDocument();
        copy.setOwner(source.getOwner());
        copy.setName(source.getName() + " (Copy)");
        copy.setTemplate(source.getTemplate());
        copy.setDataJson(source.getDataJson());
        copy.setAnalysisJson(source.getAnalysisJson());
        copy.setAnalysisAt(source.getAnalysisAt());
        copy.setOriginalFileName(source.getOriginalFileName());
        copy.setOriginalPdf(source.getOriginalPdf() == null ? null : source.getOriginalPdf().clone());
        return response(resumes.save(copy));
    }

    @Transactional
    public UploadResult upload(String ownerId, MultipartFile file) {
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("Choose a PDF file to upload.");
        if (file.getSize() > MAX_PDF_SIZE) throw new IllegalArgumentException("PDF files must be 10 MB or smaller.");
        String fileName = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        if (!fileName.toLowerCase(Locale.ROOT).endsWith(".pdf")) throw new IllegalArgumentException("Only PDF files are accepted.");
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("The uploaded PDF could not be read.");
        }
        if (bytes.length < 5 || bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D' || bytes[3] != 'F' || bytes[4] != '-') {
            throw new IllegalArgumentException("The uploaded file is not a valid PDF.");
        }

        String extractedText;
        try (PDDocument document = PDDocument.load(bytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            extractedText = stripper.getText(document);
        } catch (IOException e) {
            throw new IllegalArgumentException("This PDF could not be read. Try a non-password-protected PDF.");
        }
        ResumeParser.ParsedResume parsed = parser.parse(extractedText);
        ResumeDocument resume = new ResumeDocument();
        resume.setOwner(user(ownerId));
        resume.setName(baseName(fileName));
        resume.setOriginalFileName(fileName);
        resume.setOriginalPdf(bytes);
        resume.setDataJson(serializeData(parsed.data()));
        ResumeResponse response = response(resumes.save(resume));
        return new UploadResult(response, parsed);
    }

    @Transactional
    public JsonNode analyze(String ownerId, String id, JsonNode data, String targetRole, String jobDescription) {
        JsonNode content = data;
        ResumeDocument resume = null;
        if (id != null && !id.isBlank()) {
            resume = owned(ownerId, id);
            content = parseJson(resume.getDataJson());
        }
        String json = serializeData(content);
        JsonNode result = analysisEngine.analyze(parseJson(json), targetRole, jobDescription);
        if (resume != null) {
            resume.setAnalysisJson(result.toString());
            resume.setAnalysisAt(Instant.now());
            resumes.save(resume);
        }
        return result;
    }

    @Transactional(readOnly = true)
    public byte[] originalPdf(String ownerId, String id) {
        ResumeDocument resume = owned(ownerId, id);
        if (resume.getOriginalPdf() == null) throw new ResourceNotFoundException("This resume has no original uploaded PDF.");
        return resume.getOriginalPdf();
    }

    public byte[] exportPdf(JsonNode data, String template, String title) {
        return pdfGenerator.generate(parseJson(serializeData(data)), cleanTemplate(template), cleanName(title));
    }

    public String generateCoverLetter(JsonNode data, String role, String company, String tone, String jobDescription) {
        if (data == null || !data.isObject()) throw new IllegalArgumentException("Resume details are required to generate a cover letter.");
        if (role == null || role.isBlank() || company == null || company.isBlank()) {
            throw new IllegalArgumentException("Enter a target role and company name.");
        }
        if (mapper.valueToTree(data).toString().length() > 20000) throw new IllegalArgumentException("Resume details are too long to generate a letter.");
        String safeTone = Set.of("professional", "enthusiastic", "confident", "friendly").contains(tone) ? tone : "professional";
        String prompt = """
                Write a truthful, tailored cover letter in a %s tone for the %s position at %s.
                Use only details supported by the resume. Do not invent qualifications, metrics, achievements,
                or facts about the employer. If a job description is provided, connect the candidate's actual
                experience to it without claiming unsupported skills. Return only the finished letter.

                Candidate resume data:
                %s

                Job description:
                %s
                """.formatted(safeTone, role.trim(), company.trim(), data.toString(), jobDescription == null ? "" : jobDescription.trim());
        return gemini.generate("You write accurate job application materials. Never fabricate candidate or company facts.", prompt);
    }

    private ResumeDocument owned(String ownerId, String id) {
        return resumes.findByIdAndOwner_Id(id, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found."));
    }

    private User user(String ownerId) {
        return users.findById(ownerId).orElseThrow(() -> new ResourceNotFoundException("User not found."));
    }

    private ResumeResponse response(ResumeDocument resume) {
        return new ResumeResponse(resume.getId(), resume.getName(), resume.getTemplate(),
                parseJson(resume.getDataJson()),
                resume.getAnalysisJson() == null ? null : parseJson(resume.getAnalysisJson()),
                resume.getOriginalFileName(), resume.getCreatedAt(), resume.getUpdatedAt());
    }

    private JsonNode parseJson(String json) {
        try {
            return mapper.readTree(json);
        } catch (IOException e) {
            throw new IllegalStateException("Stored resume data could not be read.", e);
        }
    }

    private String serializeData(JsonNode data) {
        if (data == null || !data.isObject()) throw new IllegalArgumentException("Resume data must be an object.");
        try {
            return mapper.writeValueAsString(data);
        } catch (IOException e) {
            throw new IllegalArgumentException("Resume data could not be saved.");
        }
    }

    private String cleanName(String name) {
        String cleaned = name == null ? "" : name.trim();
        if (cleaned.isBlank()) return "My Resume";
        if (cleaned.length() > 160) throw new IllegalArgumentException("Resume names must be 160 characters or fewer.");
        return cleaned;
    }

    private String cleanTemplate(String template) {
        String cleaned = template == null || template.isBlank() ? "modern" : template.trim().toLowerCase(Locale.ROOT);
        if (!TEMPLATES.contains(cleaned)) throw new IllegalArgumentException("Choose one of the available resume templates.");
        return cleaned;
    }

    private String baseName(String fileName) {
        String name = fileName.replaceFirst("(?i)\\.pdf$", "").trim();
        return cleanName(name.isBlank() ? "Uploaded Resume" : name);
    }

    public record UploadResult(ResumeResponse resume, ResumeParser.ParsedResume extraction) {}
}
