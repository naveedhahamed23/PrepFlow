package com.prepflow.analytics;

import java.util.List;

public record AnalyticsResponse(
        String rangeStart,
        String rangeEnd,
        DsaSummary dsa,
        StudySummary study,
        List<ActivityItem> recentActivity,
        List<ActivityPoint> activityTrend) {

    public record DsaSummary(long totalTracked, long solved, long revisionDue,
            List<DateValue> solvedByDate, List<NamedValue> difficulty, List<TopicProgress> topics) { }

    public record StudySummary(long totalTasks, long completedTasks, long completedTaskMinutes,
            List<DateValue> completedByDate, List<NamedValue> categories) { }

    public record DateValue(String date, long count) { }

    public record NamedValue(String name, long count) { }

    public record TopicProgress(String topic, long tracked, long solved) { }

    public record ActivityItem(String id, String type, String title, String createdAt) { }

    public record ActivityPoint(String date, long dsaSolved, long studyTasksCompleted) { }
}
