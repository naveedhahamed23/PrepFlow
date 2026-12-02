package com.prepflow.interview;

import java.util.List;

public record InterviewPerformanceResponse(
        int totalInterviews,
        Double averageScore,
        Integer bestScore,
        List<TypeScore> byType,
        List<ScorePoint> scoreTrend,
        List<String> focusAreas
) {
    public record TypeScore(String type, int count, double averageScore) {}
    public record ScorePoint(String date, int score, String type) {}
}
