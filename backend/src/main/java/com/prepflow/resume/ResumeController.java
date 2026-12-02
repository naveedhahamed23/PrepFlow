package com.prepflow.resume;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.List;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/resumes")
public class ResumeController {
    private final ResumeService service;
    private final ObjectMapper mapper;

    public ResumeController(ResumeService service, ObjectMapper mapper) {
        this.service = service;
        this.mapper = mapper;
    }

    @GetMapping
    public List<ResumeApiResponse> list(@AuthenticationPrincipal String userId) {
        return service.list(userId).stream().map(this::apiResponse).toList();
    }

    @GetMapping("/{id}")
    public ResumeApiResponse get(@AuthenticationPrincipal String userId, @PathVariable String id) {
        return apiResponse(service.get(userId, id));
    }

    @PostMapping
    public ResumeApiResponse create(@AuthenticationPrincipal String userId, @Valid @RequestBody ResumeRequest request) {
        return apiResponse(service.create(userId, request.name(), request.template(), jsonNode(request.data())));
    }

    @PutMapping("/{id}")
    public ResumeApiResponse update(@AuthenticationPrincipal String userId, @PathVariable String id, @RequestBody ResumeRequest request) {
        return apiResponse(service.update(userId, id, request.name(), request.template(), jsonNode(request.data())));
    }

    @PatchMapping("/{id}/rename")
    public ResumeApiResponse rename(@AuthenticationPrincipal String userId, @PathVariable String id, @Valid @RequestBody RenameRequest request) {
        return apiResponse(service.update(userId, id, request.name(), null, null));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal String userId, @PathVariable String id) {
        service.delete(userId, id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/versions")
    public ResumeApiResponse duplicate(@AuthenticationPrincipal String userId, @PathVariable String id) {
        return apiResponse(service.duplicate(userId, id));
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UploadResponse upload(@AuthenticationPrincipal String userId, @RequestParam("file") MultipartFile file) {
        ResumeService.UploadResult result = service.upload(userId, file);
        ResumeParser.ParsedResume extraction = result.extraction();
        return new UploadResponse(apiResponse(result.resume()), extraction.warnings(),
                extraction.sectionsToReview().isEmpty() && extraction.fieldsToReview().isEmpty()
                        && extraction.data().path("unrecognizedContent").isEmpty() ? "complete" : "incomplete",
                extraction.extractedSections(), extraction.sectionsToReview(),
                extraction.extractedFields(), extraction.fieldsToReview(), extraction.ocrRequired());
    }

    @PostMapping({"/analyze", "/{id}/analyze"})
    public Object analyze(
            @AuthenticationPrincipal String userId,
            @PathVariable(required = false) String id,
            @RequestBody AnalysisRequest request
    ) {
        return jsonValue(service.analyze(userId, id, jsonNode(request.data()), request.targetRole(), request.jobDescription()));
    }

    @GetMapping("/{id}/original")
    public ResponseEntity<byte[]> original(@AuthenticationPrincipal String userId, @PathVariable String id) {
        byte[] pdf = service.originalPdf(userId, id);
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename("original-resume.pdf").build().toString())
                .body(pdf);
    }

    @PostMapping("/pdf")
    public ResponseEntity<byte[]> export(@RequestBody PdfRequest request) {
        byte[] pdf = service.exportPdf(jsonNode(request.data()), request.template(), request.name());
        String filename = request.name() == null || request.name().isBlank() ? "resume.pdf" : request.name().replaceAll("[^A-Za-z0-9._-]+", "-") + ".pdf";
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(filename).build().toString())
                .body(pdf);
    }

    @PostMapping("/cover-letter")
    public CoverLetterResponse coverLetter(@RequestBody CoverLetterRequest request) {
        return new CoverLetterResponse(service.generateCoverLetter(jsonNode(request.resumeData()), request.role(),
                request.company(), request.tone(), request.jobDescription()));
    }

    public record ResumeRequest(@NotBlank String name, String template, Object data) {}
    public record RenameRequest(@NotBlank String name) {}
    public record AnalysisRequest(Object data, String targetRole, String jobDescription) {}
    public record PdfRequest(Object data, String template, String name) {}
    public record CoverLetterRequest(Object resumeData, String role, String company, String tone, String jobDescription) {}
    public record ResumeApiResponse(
            String id,
            String name,
            String template,
            Object data,
            Object analysis,
            String originalFileName,
            java.time.Instant createdAt,
            java.time.Instant updatedAt
    ) {}
    public record UploadResponse(
            ResumeApiResponse resume,
            List<String> warnings,
            String extractionStatus,
            List<String> extractedSections,
            List<String> sectionsToReview,
            List<String> extractedFields,
            List<String> fieldsToReview,
            boolean ocrRequired
    ) {}
    public record CoverLetterResponse(String content) {}

    private ResumeApiResponse apiResponse(ResumeResponse response) {
        return new ResumeApiResponse(response.id(), response.name(), response.template(),
                jsonValue(response.data()), jsonValue(response.analysis()), response.originalFileName(),
                response.createdAt(), response.updatedAt());
    }

    private Object jsonValue(JsonNode value) {
        return value == null ? null : mapper.convertValue(value, Object.class);
    }

    private JsonNode jsonNode(Object value) {
        return value == null ? null : mapper.valueToTree(value);
    }
}
