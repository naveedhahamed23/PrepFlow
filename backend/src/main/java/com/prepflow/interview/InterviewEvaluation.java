package com.prepflow.interview;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public record InterviewEvaluation(
        Integer overallScore,
        String summary,
        List<Category> categories,
        List<String> strengths,
        List<String> improvements,
        List<String> focusAreas,
        List<QuestionFeedback> questionFeedback
) {
    public InterviewEvaluation {
        summary = summary == null ? "" : summary;
        categories = immutableList(categories);
        strengths = immutableList(strengths);
        improvements = immutableList(improvements);
        focusAreas = immutableList(focusAreas);
        questionFeedback = immutableList(questionFeedback);
    }

    private static <T> List<T> immutableList(List<T> values) {
        return values == null ? List.of() : Collections.unmodifiableList(new ArrayList<>(values));
    }

    public record Category(String name, Integer score, String evidence) {}

    public record QuestionFeedback(
            String question,
            String answer,
            Integer score,
            String whatWorked,
            String improvement,
            String suggestedResponse
    ) {}
}
