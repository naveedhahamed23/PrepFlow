package com.prepflow.aptitude;

public record AptitudeCategoryResponse(
        String id,
        String name,
        String description,
        String slug,
        long topicCount,
        long attemptedTopicCount
) {
    static AptitudeCategoryResponse from(AptitudeCategory category, long topicCount, long attemptedTopicCount) {
        return new AptitudeCategoryResponse(
                category.getId(),
                category.getName(),
                category.getDescription(),
                category.getSlug(),
                topicCount,
                attemptedTopicCount
        );
    }
}
