package com.prepflow.interview;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.io.IOException;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/interviews")
public class InterviewController {
    private final InterviewService service;

    public InterviewController(InterviewService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<InterviewSessionResponse> start(
            @AuthenticationPrincipal String userId,
            @RequestBody InterviewService.StartRequest request
    ) {
        return ResponseEntity.status(201).body(service.start(userId, request));
    }

    @GetMapping("/history")
    public List<InterviewHistoryItem> history(@AuthenticationPrincipal String userId) {
        return service.history(userId);
    }

    @GetMapping("/performance")
    public InterviewPerformanceResponse performance(@AuthenticationPrincipal String userId) {
        return service.performance(userId);
    }

    @GetMapping("/{id}")
    public InterviewSessionResponse get(@AuthenticationPrincipal String userId, @PathVariable String id) {
        return service.get(userId, id);
    }

    @PostMapping("/{id}/turns")
    public InterviewSessionResponse answer(
            @AuthenticationPrincipal String userId,
            @PathVariable String id,
            @Valid @RequestBody AnswerRequest request
    ) {
        return service.answer(userId, id, new InterviewService.AnswerRequest(request.text(), request.requestId()));
    }

    @PostMapping(value = "/{id}/voice-turns", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public InterviewSessionResponse voiceAnswer(
            @AuthenticationPrincipal String userId,
            @PathVariable String id,
            @RequestParam @NotBlank String requestId,
            @RequestParam("audio") MultipartFile audio
    ) {
        try {
            return service.voiceAnswer(userId, id, requestId, audio.getBytes(), audio.getContentType());
        } catch (IOException e) {
            throw new IllegalArgumentException("The voice recording could not be read.");
        }
    }

    @PostMapping(value = "/{id}/transcription", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public InterviewService.TranscriptionResponse transcribe(
            @AuthenticationPrincipal String userId,
            @PathVariable String id,
            @RequestParam("audio") MultipartFile audio
    ) {
        try {
            return new InterviewService.TranscriptionResponse(
                    service.transcribe(userId, id, audio.getBytes(), audio.getContentType()));
        } catch (IOException e) {
            throw new IllegalArgumentException("The voice recording could not be read.");
        }
    }

    @PostMapping("/{id}/speech")
    public ResponseEntity<byte[]> speech(
            @AuthenticationPrincipal String userId,
            @PathVariable String id,
            @Valid @RequestBody SpeechRequest request
    ) {
        byte[] audio = service.speech(userId, id, request.text());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("audio/wav"))
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename("interviewer.wav").build().toString())
                .body(audio);
    }

    @PatchMapping("/{id}/pause")
    public InterviewSessionResponse pause(@AuthenticationPrincipal String userId, @PathVariable String id) {
        return service.pause(userId, id);
    }

    @PatchMapping("/{id}/resume")
    public InterviewSessionResponse resume(@AuthenticationPrincipal String userId, @PathVariable String id) {
        return service.resume(userId, id);
    }

    @PostMapping("/{id}/complete")
    public InterviewSessionResponse complete(@AuthenticationPrincipal String userId, @PathVariable String id) {
        return service.complete(userId, id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal String userId, @PathVariable String id) {
        service.delete(userId, id);
        return ResponseEntity.noContent().build();
    }

    public record AnswerRequest(@NotBlank @Size(max = 12000) String text, @NotBlank String requestId) {}
    public record SpeechRequest(@NotBlank @Size(max = 5000) String text) {}
}
