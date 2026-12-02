package com.prepflow.aptitude;

import java.time.Instant;
import java.util.Map;

public record AptitudeCatalogTopicResponse(
        String id,
        String name,
        String description,
        String slug,
        String categoryId,
        String categoryName,
        long availableQuestions,
        Map<String, Long> difficultyCounts,
        long questionsAttempted,
        long testsCompleted,
        Integer accuracy,
        Instant lastPracticed
) {
    static AptitudeCatalogTopicResponse from(AptitudeCatalogTopic topic) {
        return new AptitudeCatalogTopicResponse(
                topic.getId(),
                topic.getName(),
                topic.getDescription(),
                topic.getSlug(),
                topic.getCategory().getId(),
                topic.getCategory().getName(),
                0,
                Map.of(),
                0,
                0,
                null,
                null
        );
    }

    static AptitudeCatalogTopicResponse from(
            AptitudeCatalogTopic topic,
            long availableQuestions,
            Map<String, Long> difficultyCounts,
            long questionsAttempted,
            long testsCompleted,
            Integer accuracy,
            Instant lastPracticed
    ) {
        return new AptitudeCatalogTopicResponse(
                topic.getId(),
                topic.getName(),
                topic.getDescription(),
                topic.getSlug(),
                topic.getCategory().getId(),
                topic.getCategory().getName(),
                availableQuestions,
                difficultyCounts,
                questionsAttempted,
                testsCompleted,
                accuracy,
                lastPracticed
        );
    }
}
