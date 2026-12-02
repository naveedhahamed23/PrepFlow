package com.prepflow.interview;

import java.time.Instant;

public record InterviewHistoryItem(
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
        Integer score,
        Instant createdAt,
        Instant updatedAt,
        Instant completedAt
) {}
