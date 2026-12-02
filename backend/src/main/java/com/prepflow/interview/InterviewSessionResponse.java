package com.prepflow.interview;

import java.time.Instant;
import java.util.List;

public record InterviewSessionResponse(
        String id,
        String type,
        String customType,
        String topic,
        String customTopic,
        String difficulty,
        int durationMinutes,
        String mode,
        String language,
        String status,
        int elapsedSeconds,
        Instant createdAt,
        Instant updatedAt,
        Instant completedAt,
        List<Turn> transcript,
        InterviewEvaluation evaluation,
        String error
) {
    public record Turn(String id, String role, String text, Instant createdAt, String requestId, boolean shouldFinish) {}
}
