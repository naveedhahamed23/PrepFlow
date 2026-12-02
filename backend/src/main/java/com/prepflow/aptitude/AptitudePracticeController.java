package com.prepflow.aptitude;

import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/aptitude")
public class AptitudePracticeController {
    private final AptitudePracticeService practice;

    public AptitudePracticeController(AptitudePracticeService practice) {
        this.practice = practice;
    }

    @GetMapping("/topics/{topicId}/practice")
    public AptitudePracticeService.PracticeOverview overview(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID topicId
    ) {
        return practice.overview(topicId.toString(), userId);
    }

    @PostMapping("/topics/{topicId}/attempts")
    @ResponseStatus(HttpStatus.CREATED)
    public AptitudePracticeService.AttemptSession create(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID topicId,
            @RequestBody AptitudePracticeService.CreateAttemptRequest request
    ) {
        return practice.createAttempt(userId, topicId.toString(), request);
    }

    @GetMapping("/attempts/{attemptId}")
    public AptitudePracticeService.AttemptSession attempt(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID attemptId
    ) {
        return practice.getAttempt(userId, attemptId.toString());
    }

    @PutMapping("/attempts/{attemptId}/questions/{questionId}")
    public AptitudePracticeService.AttemptSession answer(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID attemptId,
            @PathVariable UUID questionId,
            @RequestBody AptitudePracticeService.AnswerRequest request
    ) {
        return practice.saveAnswer(userId, attemptId.toString(), questionId.toString(), request);
    }

    @PostMapping("/attempts/{attemptId}/submit")
    public AptitudePracticeService.AttemptResult submit(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID attemptId
    ) {
        return practice.submit(userId, attemptId.toString());
    }

    @GetMapping("/attempts/{attemptId}/result")
    public AptitudePracticeService.AttemptResult result(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID attemptId
    ) {
        return practice.getResult(userId, attemptId.toString());
    }

    @GetMapping("/history")
    public java.util.List<AptitudePracticeService.RecentAttempt> history(
            @AuthenticationPrincipal String userId
    ) {
        return practice.history(userId);
    }

    @GetMapping("/analytics")
    public AptitudePracticeService.Analytics analytics(@AuthenticationPrincipal String userId) {
        return practice.analytics(userId);
    }
}
