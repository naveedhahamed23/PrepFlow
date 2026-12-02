package com.prepflow.analytics;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.prepflow.activity.Activity;
import com.prepflow.activity.ActivityRepository;
import com.prepflow.activity.ActivityType;
import com.prepflow.dsa.DsaProblem;
import com.prepflow.dsa.DsaProblemRepository;
import com.prepflow.planner.StudyTask;
import com.prepflow.planner.StudyTaskRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.stereotype.Service;

@Service
public class AnalyticsService {
    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");

    private final DsaProblemRepository dsaProblems;
    private final StudyTaskRepository studyTasks;
    private final ActivityRepository activities;
    private final ObjectMapper mapper;

    public AnalyticsService(DsaProblemRepository dsaProblems, StudyTaskRepository studyTasks,
            ActivityRepository activities, ObjectMapper mapper) {
        this.dsaProblems = dsaProblems;
        this.studyTasks = studyTasks;
        this.activities = activities;
        this.mapper = mapper;
    }

    public AnalyticsResponse getAnalytics(String userId, String requestedRange) {
        LocalDate today = LocalDate.now(APP_ZONE);
        List<DsaProblem> problems = dsaProblems.findAllByUser_IdOrderByTitleAsc(userId);
        List<StudyTask> tasks = studyTasks.findAllByUser_Id(userId);
        List<Activity> userActivities = activities.findByUser_IdOrderByCreatedAtDesc(userId);
        LocalDate start = rangeStart(requestedRange, today, problems, userActivities);

        List<DsaProblem> solvedProblems = problems.stream()
                .filter(problem -> "Solved".equalsIgnoreCase(problem.getStatus())).toList();
        List<DsaProblem> inRangeSolved = solvedProblems.stream()
                .filter(problem -> inRange(problem.getSolvedOn(), start, today)).toList();
        Map<LocalDate, Long> solvedByDate = new TreeMap<>();
        inRangeSolved.stream().filter(problem -> problem.getSolvedOn() != null)
                .forEach(problem -> solvedByDate.merge(problem.getSolvedOn(), 1L, Long::sum));

        Map<String, Long> difficulty = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        solvedProblems.forEach(problem -> difficulty.merge(label(problem.getDifficulty()), 1L, Long::sum));
        Map<String, TopicCounts> topics = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        problems.forEach(problem -> {
            TopicCounts counts = topics.computeIfAbsent(label(problem.getTopic()), ignored -> new TopicCounts());
            counts.tracked++;
            if ("Solved".equalsIgnoreCase(problem.getStatus())) counts.solved++;
        });

        List<Activity> completionEvents = userActivities.stream()
                .filter(activity -> activity.getType() == ActivityType.STUDY_TASK_COMPLETED)
                .filter(activity -> inRange(activityDate(activity), start, today)).toList();
        Map<LocalDate, Long> completedByDate = new TreeMap<>();
        completionEvents.stream().map(this::activityDate).filter(date -> date != null)
                .forEach(date -> completedByDate.merge(date, 1L, Long::sum));

        long completed = tasks.stream().filter(StudyTask::isDone).count();
        long completedMinutes = tasks.stream().filter(StudyTask::isDone)
                .mapToLong(task -> task.getDuration() == null ? 0 : task.getDuration()).sum();
        Map<String, Long> categories = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        tasks.forEach(task -> categories.merge(label(task.getSubject()), 1L, Long::sum));

        List<Activity> relevantActivity = userActivities.stream()
                .filter(activity -> activity.getType() == ActivityType.DSA_SOLVED
                        || activity.getType() == ActivityType.STUDY_TASK_COMPLETED)
                .filter(activity -> inRange(activityDate(activity), start, today))
                .toList();
        List<AnalyticsResponse.ActivityPoint> activityTrend = trend(start, today, userActivities);
        List<AnalyticsResponse.ActivityItem> recent = relevantActivity.stream().limit(12)
                .map(this::mapActivity).toList();

        long revisionDue = problems.stream().filter(problem -> problem.getRevisionDate() != null
                && !problem.getRevisionDate().isAfter(today)).count();

        return new AnalyticsResponse(start.toString(), today.toString(),
                new AnalyticsResponse.DsaSummary(problems.size(), solvedProblems.size(), revisionDue,
                        dateValues(solvedByDate), namedValues(difficulty), topicValues(topics)),
                new AnalyticsResponse.StudySummary(tasks.size(), completed, completedMinutes,
                        dateValues(completedByDate), namedValues(categories)),
                recent, activityTrend);
    }

    private LocalDate rangeStart(String range, LocalDate today, List<DsaProblem> problems, List<Activity> events) {
        return switch (range == null ? "30d" : range.toLowerCase()) {
            case "7d" -> today.minusDays(6);
            case "90d" -> today.minusDays(89);
            case "year" -> today.withDayOfYear(1);
            case "all" -> earliestDate(today, problems, events);
            default -> today.minusDays(29);
        };
    }

    private LocalDate earliestDate(LocalDate today, List<DsaProblem> problems, List<Activity> events) {
        return java.util.stream.Stream.concat(
                problems.stream().map(DsaProblem::getSolvedOn),
                events.stream()
                        .filter(activity -> activity.getType() == ActivityType.DSA_SOLVED
                                || activity.getType() == ActivityType.STUDY_TASK_COMPLETED)
                        .map(this::activityDate))
                .filter(date -> date != null && !date.isAfter(today))
                .min(Comparator.naturalOrder()).orElse(today);
    }

    private boolean inRange(LocalDate date, LocalDate start, LocalDate end) {
        return date != null && !date.isBefore(start) && !date.isAfter(end);
    }

    private LocalDate activityDate(Activity activity) {
        Instant createdAt = activity.getCreatedAt();
        return createdAt == null ? null : createdAt.atZone(APP_ZONE).toLocalDate();
    }

    private List<AnalyticsResponse.ActivityPoint> trend(LocalDate start, LocalDate end, List<Activity> events) {
        Map<LocalDate, long[]> daily = new LinkedHashMap<>();
        for (LocalDate date = start; !date.isAfter(end); date = date.plusDays(1)) {
            daily.put(date, new long[2]);
        }
        events.stream().filter(activity -> activity.getType() == ActivityType.DSA_SOLVED
                        || activity.getType() == ActivityType.STUDY_TASK_COMPLETED)
                .forEach(activity -> {
                    long[] counts = daily.get(activityDate(activity));
                    if (counts == null) return;
                    if (activity.getType() == ActivityType.DSA_SOLVED) counts[0]++;
                    else counts[1]++;
                });
        List<AnalyticsResponse.ActivityPoint> points = new ArrayList<>();
        daily.forEach((date, counts) -> points.add(new AnalyticsResponse.ActivityPoint(
                date.toString(), counts[0], counts[1])));
        return points;
    }

    private List<AnalyticsResponse.DateValue> dateValues(Map<LocalDate, Long> values) {
        return values.entrySet().stream().map(entry ->
                new AnalyticsResponse.DateValue(entry.getKey().toString(), entry.getValue())).toList();
    }

    private List<AnalyticsResponse.NamedValue> namedValues(Map<String, Long> values) {
        return values.entrySet().stream().map(entry ->
                new AnalyticsResponse.NamedValue(entry.getKey(), entry.getValue())).toList();
    }

    private List<AnalyticsResponse.TopicProgress> topicValues(Map<String, TopicCounts> values) {
        return values.entrySet().stream().map(entry -> new AnalyticsResponse.TopicProgress(
                entry.getKey(), entry.getValue().tracked, entry.getValue().solved)).toList();
    }

    private AnalyticsResponse.ActivityItem mapActivity(Activity activity) {
        String title;
        if (activity.getType() == ActivityType.DSA_SOLVED) {
            String problemTitle = metadataText(activity.getMetadata(), "problemName", "title", "taskTitle");
            if (problemTitle == null && activity.getMetadata() != null
                    && !activity.getMetadata().isBlank()
                    && !activity.getMetadata().trim().startsWith("{")) {
                problemTitle = activity.getMetadata().trim();
            }
            title = problemTitle == null ? "Solved a DSA problem" : "Solved " + problemTitle;
        } else {
            String taskTitle = metadataText(activity.getMetadata(), "taskTitle", "title");
            title = taskTitle == null ? "Completed a study task" : "Completed " + taskTitle;
        }
        return new AnalyticsResponse.ActivityItem(activity.getId(), activity.getType().name(), title,
                activity.getCreatedAt() == null ? null : activity.getCreatedAt().toString());
    }

    private String metadataText(String metadata, String... fields) {
        if (metadata == null || metadata.isBlank()) return null;
        try {
            JsonNode root = mapper.readTree(metadata);
            if (root.isTextual() && !root.asText().isBlank()) return root.asText().trim();
            for (String field : fields) {
                JsonNode value = root.path(field);
                if (value.isTextual() && !value.asText().isBlank()) return value.asText().trim();
            }
        } catch (JsonProcessingException ignored) {
            return null;
        }
        return null;
    }

    private String label(String value) {
        return value == null || value.isBlank() ? "Uncategorized" : value.trim();
    }

    private static class TopicCounts {
        private long tracked;
        private long solved;
    }
}
