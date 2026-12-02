package com.prepflow.leaderboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.prepflow.dsa.DsaProblemRepository;
import com.prepflow.planner.StudyTaskRepository;
import com.prepflow.progression.XpEvent;
import com.prepflow.progression.XpEventRepository;
import com.prepflow.user.User;
import com.prepflow.user.UserFollowRepository;
import com.prepflow.user.UserRepository;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.Test;

class LeaderboardServiceTest {
    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");

    private final UserRepository users = mock(UserRepository.class);
    private final DsaProblemRepository problems = mock(DsaProblemRepository.class);
    private final StudyTaskRepository tasks = mock(StudyTaskRepository.class);
    private final UserFollowRepository follows = mock(UserFollowRepository.class);
    private final XpEventRepository xpEvents = mock(XpEventRepository.class);

    @Test
    void ranksLifetimeXpAndIncludesTheCurrentUserAndFollowedLearners() {
        when(users.findLeaderboardProfiles()).thenReturn(List.of(
                new Profile("user-a", "alpha", "Alpha Learner", "College A", 22, 1),
                new Profile("user-b", "bravo", "Bravo Learner", "College B", 30, 1),
                new Profile("user-c", "charlie", "Charlie Learner", "College C", 0, 1)));
        when(problems.countSolvedByUser()).thenReturn(List.of(
                new SolvedCount("user-a", 2), new SolvedCount("user-b", 1)));
        when(tasks.countCompletedByUser()).thenReturn(List.of(
                new CompletedCount("user-a", 1), new CompletedCount("user-b", 10)));
        when(tasks.sumCompletedMinutesByUser()).thenReturn(List.of(new StudyMinutes("user-a", 90)));
        when(follows.findFollowingIds("user-a")).thenReturn(List.of("user-b"));
        when(follows.findFollowingIds(eq("user-a"), anyCollection())).thenReturn(List.of("user-b"));
        when(xpEvents.findByUser_IdAndCreatedAtGreaterThanEqualAndCreatedAtLessThanOrderByCreatedAtAsc(
                eq("user-a"), any(Instant.class), any(Instant.class))).thenReturn(List.of());

        LeaderboardService service = new LeaderboardService(users, problems, tasks, follows, xpEvents);
        LeaderboardResponse global = service.getLeaderboard("user-a", "global", "all-time", "xp", 1, 10);
        LeaderboardResponse following = service.getLeaderboard("user-a", "following", "all-time", "xp", 1, 10);

        assertThat(global.entries()).extracting(LeaderboardResponse.Entry::userId)
                .containsExactly("user-b", "user-a");
        assertThat(global.entries()).extracting(LeaderboardResponse.Entry::xp)
                .containsExactly(30L, 22L);
        assertThat(global.currentUserRank()).isEqualTo(2);
        assertThat(global.entries().get(1).studyMinutes()).isEqualTo(90);
        assertThat(following.entries()).extracting(LeaderboardResponse.Entry::userId)
                .containsExactly("user-b", "user-a");
        assertThat(following.currentUser().rank()).isEqualTo(2);
        assertThat(following.entries()).allSatisfy(entry -> assertThat(entry.userId())
                .isNotEqualTo("user-c"));
    }

    @Test
    void weeklyRankUsesOnlyTimestampedWeeklyXpWhileShowingLifetimeProgressSeparately() {
        when(users.findLeaderboardProfiles()).thenReturn(List.of(
                new Profile("user-a", "alpha", "Alpha Learner", "College A", 80, 1),
                new Profile("user-b", "bravo", "Bravo Learner", "College B", 120, 1)));
        when(problems.countSolvedByUser()).thenReturn(List.of());
        when(tasks.countCompletedByUser()).thenReturn(List.of());
        when(tasks.sumCompletedMinutesByUser()).thenReturn(List.of());
        when(follows.findFollowingIds("user-a")).thenReturn(List.of());
        when(xpEvents.sumXpByUserBetween(any(Instant.class), any(Instant.class)))
                .thenReturn(List.of(new PeriodXp("user-a", 10)));
        User historicalUser = new User();
        XpEvent event = new XpEvent(historicalUser, "DSA_SOLVED", "problem-1", 10, Instant.now());
        when(xpEvents.findByUser_IdAndCreatedAtGreaterThanEqualAndCreatedAtLessThanOrderByCreatedAtAsc(
                eq("user-a"), any(Instant.class), any(Instant.class))).thenReturn(List.of(event));

        LeaderboardResponse response = new LeaderboardService(users, problems, tasks, follows, xpEvents)
                .getLeaderboard("user-a", "global", "weekly", "xp", 1, 10);

        LocalDate monday = response.weeklyProgress().getFirst().date();
        Instant weekStart = monday.atStartOfDay(APP_ZONE).toInstant();
        assertThat(monday.getDayOfWeek()).isEqualTo(DayOfWeek.MONDAY);
        assertThat(response.entries()).extracting(LeaderboardResponse.Entry::userId).containsExactly("user-a");
        assertThat(response.currentUser().xp()).isEqualTo(10);
        assertThat(response.currentUser().lifetimeXp()).isEqualTo(80);
        assertThat(response.weeklyProgress()).extracting(LeaderboardResponse.WeeklyPoint::date)
                .containsExactly(monday, monday.plusDays(1), monday.plusDays(2), monday.plusDays(3),
                        monday.plusDays(4), monday.plusDays(5), monday.plusDays(6));
        assertThat(response.weeklyProgress()).anySatisfy(point -> assertThat(point.xp()).isEqualTo(10));
        org.mockito.ArgumentCaptor<Instant> periodEnd = org.mockito.ArgumentCaptor.forClass(Instant.class);
        org.mockito.ArgumentCaptor<Instant> chartEnd = org.mockito.ArgumentCaptor.forClass(Instant.class);
        org.mockito.Mockito.verify(xpEvents).sumXpByUserBetween(eq(weekStart), periodEnd.capture());
        org.mockito.Mockito.verify(xpEvents)
                .findByUser_IdAndCreatedAtGreaterThanEqualAndCreatedAtLessThanOrderByCreatedAtAsc(
                        eq("user-a"), eq(weekStart), chartEnd.capture());
        assertThat(chartEnd.getValue()).isEqualTo(periodEnd.getValue());
    }

    @Test
    void monthlyRankStartsAtMidnightInTheApplicationTimezone() {
        when(users.findLeaderboardProfiles()).thenReturn(List.of(
                new Profile("user-a", "alpha", "Alpha Learner", "College A", 80, 1)));
        when(problems.countSolvedByUser()).thenReturn(List.of());
        when(tasks.countCompletedByUser()).thenReturn(List.of());
        when(tasks.sumCompletedMinutesByUser()).thenReturn(List.of());
        when(follows.findFollowingIds("user-a")).thenReturn(List.of());
        when(xpEvents.sumXpByUserBetween(any(Instant.class), any(Instant.class)))
                .thenReturn(List.of(new PeriodXp("user-a", 5)));
        when(xpEvents.findByUser_IdAndCreatedAtGreaterThanEqualAndCreatedAtLessThanOrderByCreatedAtAsc(
                eq("user-a"), any(Instant.class), any(Instant.class))).thenReturn(List.of());

        new LeaderboardService(users, problems, tasks, follows, xpEvents)
                .getLeaderboard("user-a", "global", "monthly", "xp", 1, 10);

        org.mockito.ArgumentCaptor<Instant> startCaptor = org.mockito.ArgumentCaptor.forClass(Instant.class);
        org.mockito.Mockito.verify(xpEvents).sumXpByUserBetween(startCaptor.capture(), any(Instant.class));
        LocalDate monthStart = startCaptor.getValue().atZone(APP_ZONE).toLocalDate();
        assertThat(monthStart.getDayOfMonth()).isEqualTo(1);
        assertThat(monthStart.atStartOfDay(APP_ZONE).toInstant()).isEqualTo(startCaptor.getValue());
    }

    private record Profile(String id, String username, String displayName, String college, Integer xp, Integer level)
            implements UserRepository.LeaderboardProfileProjection {
        @Override public String getId() { return id; }
        @Override public String getUsername() { return username; }
        @Override public String getDisplayName() { return displayName; }
        @Override public String getCollege() { return college; }
        @Override public Integer getXp() { return xp; }
        @Override public Integer getLevel() { return level; }
    }

    private record SolvedCount(String userId, long count) implements DsaProblemRepository.UserCountProjection {
        @Override public String getUserId() { return userId; }
        @Override public long getCount() { return count; }
    }

    private record CompletedCount(String userId, long count) implements StudyTaskRepository.UserCountProjection {
        @Override public String getUserId() { return userId; }
        @Override public long getCount() { return count; }
    }

    private record StudyMinutes(String userId, long minutes) implements StudyTaskRepository.UserStudyMinutesProjection {
        @Override public String getUserId() { return userId; }
        @Override public long getMinutes() { return minutes; }
    }

    private record PeriodXp(String userId, long points) implements XpEventRepository.UserXpProjection {
        @Override public String getUserId() { return userId; }
        @Override public long getPoints() { return points; }
    }
}
