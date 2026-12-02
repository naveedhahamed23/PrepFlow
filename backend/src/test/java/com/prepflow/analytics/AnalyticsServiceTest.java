package com.prepflow.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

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
import java.util.List;
import org.junit.jupiter.api.Test;

class AnalyticsServiceTest {
    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");

    @Test
    void filtersRecentActivityByInclusiveApplicationDateRangeAndMapsSavedTitles() {
        LocalDate today = LocalDate.now(APP_ZONE);
        LocalDate rangeStart = today.minusDays(6);

        Activity firstDayCompletion = activity(
                ActivityType.STUDY_TASK_COMPLETED,
                rangeStart.atTime(0, 5).atZone(APP_ZONE).toInstant(),
                "{\"taskTitle\":\"Practice DSA\"}");
        Activity firstDayDsaSolve = activity(
                ActivityType.DSA_SOLVED,
                rangeStart.atTime(12, 0).atZone(APP_ZONE).toInstant(),
                "Two Sum");
        Activity beforeRange = activity(
                ActivityType.STUDY_TASK_COMPLETED,
                rangeStart.minusDays(1).atTime(23, 59).atZone(APP_ZONE).toInstant(),
                "{\"taskTitle\":\"Outside window\"}");

        DsaProblem solvedProblem = problem("Two Sum", "Solved", "Easy", "Arrays", rangeStart, null);
        DsaProblem dueProblem = problem("Graph Paths", "In Progress", "Medium", "Graphs", null, today.minusDays(1));
        StudyTask completedTask = task("Practice DSA", "DSA", 45, true);
        StudyTask pendingTask = task("Read notes", "Theory", 30, false);

        DsaProblemRepository dsaProblems = mock(DsaProblemRepository.class);
        StudyTaskRepository studyTasks = mock(StudyTaskRepository.class);
        ActivityRepository activities = mock(ActivityRepository.class);
        when(dsaProblems.findAllByUser_IdOrderByTitleAsc("user-17"))
                .thenReturn(List.of(solvedProblem, dueProblem));
        when(studyTasks.findAllByUser_Id("user-17")).thenReturn(List.of(completedTask, pendingTask));
        when(activities.findByUser_IdOrderByCreatedAtDesc("user-17"))
                .thenReturn(List.of(firstDayDsaSolve, firstDayCompletion, beforeRange));

        AnalyticsService service = new AnalyticsService(
                dsaProblems, studyTasks, activities, new ObjectMapper());

        AnalyticsResponse response = service.getAnalytics("user-17", "7d");

        assertThat(response.rangeStart()).isEqualTo(rangeStart.toString());
        assertThat(response.rangeEnd()).isEqualTo(today.toString());
        assertThat(response.recentActivity())
                .extracting(AnalyticsResponse.ActivityItem::title)
                .containsExactly("Solved Two Sum", "Completed Practice DSA")
                .doesNotContain("Completed Outside window");
        assertThat(response.activityTrend()).hasSize(7);
        assertThat(response.activityTrend().getFirst().date()).isEqualTo(rangeStart.toString());
        assertThat(response.activityTrend().getFirst().studyTasksCompleted()).isEqualTo(1);
        assertThat(response.dsa().totalTracked()).isEqualTo(2);
        assertThat(response.dsa().solved()).isEqualTo(1);
        assertThat(response.dsa().revisionDue()).isEqualTo(1);
        assertThat(response.study().totalTasks()).isEqualTo(2);
        assertThat(response.study().completedTasks()).isEqualTo(1);
        assertThat(response.study().completedTaskMinutes()).isEqualTo(45);
        verify(dsaProblems).findAllByUser_IdOrderByTitleAsc("user-17");
        verify(studyTasks).findAllByUser_Id("user-17");
        verify(activities).findByUser_IdOrderByCreatedAtDesc("user-17");
    }

    @Test
    void safelyUsesGenericActivityTitlesWhenMetadataHasNoDisplayName() {
        LocalDate today = LocalDate.now(APP_ZONE);
        Activity dsaEvent = activity(
                ActivityType.DSA_SOLVED,
                today.atTime(10, 0).atZone(APP_ZONE).toInstant(),
                "{\"difficulty\":\"Easy\"}");
        Activity taskEvent = activity(
                ActivityType.STUDY_TASK_COMPLETED,
                today.atTime(9, 0).atZone(APP_ZONE).toInstant(),
                "{\"taskId\":\"task-4\"}");
        Activity encodedDsaTitle = activity(
                ActivityType.DSA_SOLVED,
                today.atTime(8, 0).atZone(APP_ZONE).toInstant(),
                "\"Valid DSA title\"");

        DsaProblemRepository dsaProblems = mock(DsaProblemRepository.class);
        StudyTaskRepository studyTasks = mock(StudyTaskRepository.class);
        ActivityRepository activities = mock(ActivityRepository.class);
        when(dsaProblems.findAllByUser_IdOrderByTitleAsc("user-22")).thenReturn(List.of());
        when(studyTasks.findAllByUser_Id("user-22")).thenReturn(List.of());
        when(activities.findByUser_IdOrderByCreatedAtDesc("user-22"))
                .thenReturn(List.of(dsaEvent, taskEvent, encodedDsaTitle));

        AnalyticsService service = new AnalyticsService(
                dsaProblems, studyTasks, activities, new ObjectMapper());

        AnalyticsResponse response = service.getAnalytics("user-22", "7d");

        assertThat(response.recentActivity())
                .extracting(AnalyticsResponse.ActivityItem::title)
                .containsExactly("Solved a DSA problem", "Completed a study task", "Solved Valid DSA title");
    }

    private static Activity activity(ActivityType type, Instant createdAt, String metadata) {
        Activity activity = new Activity();
        activity.setType(type);
        activity.setCreatedAt(createdAt);
        activity.setMetadata(metadata);
        return activity;
    }

    private static DsaProblem problem(
            String title,
            String status,
            String difficulty,
            String topic,
            LocalDate solvedOn,
            LocalDate revisionDate) {
        DsaProblem problem = new DsaProblem();
        problem.setTitle(title);
        problem.setStatus(status);
        problem.setDifficulty(difficulty);
        problem.setTopic(topic);
        problem.setSolvedOn(solvedOn);
        problem.setRevisionDate(revisionDate);
        return problem;
    }

    private static StudyTask task(String title, String subject, Integer duration, boolean done) {
        StudyTask task = new StudyTask();
        task.setTitle(title);
        task.setSubject(subject);
        task.setDuration(duration);
        task.setDone(done);
        return task;
    }
}
