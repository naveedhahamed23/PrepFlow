package com.prepflow.leaderboard;

import com.prepflow.dsa.DsaProblemRepository;
import com.prepflow.planner.StudyTaskRepository;
import com.prepflow.progression.XpEvent;
import com.prepflow.progression.XpEventRepository;
import com.prepflow.user.UserFollowRepository;
import com.prepflow.user.UserRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;

@Service
public class LeaderboardService {
    private static final int XP_PER_LEVEL = 1000;
    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");
    private final UserRepository users;
    private final DsaProblemRepository dsaProblems;
    private final StudyTaskRepository studyTasks;
    private final UserFollowRepository follows;
    private final XpEventRepository xpEvents;

    public LeaderboardService(UserRepository users, DsaProblemRepository dsaProblems,
            StudyTaskRepository studyTasks, UserFollowRepository follows, XpEventRepository xpEvents) {
        this.users = users;
        this.dsaProblems = dsaProblems;
        this.studyTasks = studyTasks;
        this.follows = follows;
        this.xpEvents = xpEvents;
    }

    public LeaderboardResponse getLeaderboard(String currentUserId, String requestedScope,
            String requestedPeriod, String requestedSort, int requestedPage, int requestedPageSize) {
        String scope = normalize(requestedScope);
        String period = normalize(requestedPeriod);
        String sort = normalize(requestedSort);
        if (!Set.of("global", "following", "college").contains(scope)) {
            throw new IllegalArgumentException("Scope must be global, following, or college.");
        }
        if (!Set.of("weekly", "monthly", "all-time").contains(period)) {
            throw new IllegalArgumentException("Period must be weekly, monthly, or all-time.");
        }
        if (!sort.equals("xp")) throw new IllegalArgumentException("XP is the only supported leaderboard sort.");

        List<UserRepository.LeaderboardProfileProjection> profiles = users.findLeaderboardProfiles();
        Map<String, UserRepository.LeaderboardProfileProjection> profilesById = new HashMap<>();
        profiles.forEach(profile -> profilesById.put(profile.getId(), profile));
        UserRepository.LeaderboardProfileProjection currentProfile = profilesById.get(currentUserId);
        String collegeScope = currentProfile == null ? null : cleanCollege(currentProfile.getCollege());

        Map<String, Long> dsaCounts = new HashMap<>();
        dsaProblems.countSolvedByUser().forEach(row -> dsaCounts.put(row.getUserId(), row.getCount()));
        Map<String, Long> completedTaskCounts = new HashMap<>();
        studyTasks.countCompletedByUser().forEach(row -> completedTaskCounts.put(row.getUserId(), row.getCount()));
        Map<String, Long> completedMinutes = new HashMap<>();
        studyTasks.sumCompletedMinutesByUser().forEach(row -> completedMinutes.put(row.getUserId(), row.getMinutes()));

        Instant now = Instant.now();
        Instant periodStart = periodStart(period, now);
        Map<String, Long> periodXp = period.equals("all-time") ? Map.of() : xpEvents
                .sumXpByUserBetween(periodStart, now).stream()
                .collect(java.util.stream.Collectors.toMap(
                        XpEventRepository.UserXpProjection::getUserId,
                        XpEventRepository.UserXpProjection::getPoints));

        Set<String> followedIds = new HashSet<>(follows.findFollowingIds(currentUserId));
        Set<String> visibleUserIds = null;
        if (scope.equals("following")) {
            visibleUserIds = new HashSet<>(followedIds);
            visibleUserIds.add(currentUserId);
        }
        Set<String> scopeUserIds = visibleUserIds;
        List<Candidate> ranked = profiles.stream()
                .filter(profile -> scopeUserIds == null || scopeUserIds.contains(profile.getId()))
                .filter(profile -> !scope.equals("college") || collegeScope != null
                        && collegeScope.equalsIgnoreCase(cleanCollege(profile.getCollege())))
                .map(profile -> {
                    long lifetimeXp = profile.getXp() == null ? 0 : profile.getXp();
                    long rankXp = period.equals("all-time") ? lifetimeXp : periodXp.getOrDefault(profile.getId(), 0L);
                    return new Candidate(profile.getId(), profile.getUsername(), profile.getDisplayName(),
                            cleanCollege(profile.getCollege()), rankXp, lifetimeXp,
                            profile.getLevel() == null ? 1 : profile.getLevel(),
                            dsaCounts.getOrDefault(profile.getId(), 0L),
                            completedTaskCounts.getOrDefault(profile.getId(), 0L),
                            completedMinutes.getOrDefault(profile.getId(), 0L));
                })
                .filter(candidate -> candidate.rankXp() > 0)
                .sorted(Comparator.comparingLong(Candidate::rankXp).reversed()
                        .thenComparing(Candidate::username, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(Candidate::userId))
                .toList();

        int pageSize = Math.max(1, Math.min(requestedPageSize, 50));
        int totalPages = Math.max(1, (int) Math.ceil(ranked.size() / (double) pageSize));
        int page = Math.min(Math.max(requestedPage, 1), totalPages);
        int from = Math.min((page - 1) * pageSize, ranked.size());
        int to = Math.min(from + pageSize, ranked.size());
        Candidate currentCandidate = ranked.stream().filter(candidate -> candidate.userId().equals(currentUserId))
                .findFirst().orElse(null);
        int currentRank = currentCandidate == null ? 0 : ranked.indexOf(currentCandidate) + 1;

        Set<String> outputIds = new HashSet<>();
        ranked.stream().limit(3).map(Candidate::userId).forEach(outputIds::add);
        ranked.subList(from, to).stream().map(Candidate::userId).forEach(outputIds::add);
        if (currentCandidate != null) outputIds.add(currentCandidate.userId());
        if (!outputIds.isEmpty()) followedIds.addAll(follows.findFollowingIds(currentUserId, outputIds));

        List<LeaderboardResponse.Entry> podium = new ArrayList<>();
        for (int index = 0; index < Math.min(3, ranked.size()); index++) {
            podium.add(toEntry(ranked.get(index), index + 1, currentUserId, followedIds));
        }
        List<LeaderboardResponse.Entry> entries = new ArrayList<>();
        for (int index = from; index < to; index++) {
            entries.add(toEntry(ranked.get(index), index + 1, currentUserId, followedIds));
        }
        LeaderboardResponse.Entry currentUser = currentCandidate == null ? null
                : toEntry(currentCandidate, currentRank, currentUserId, followedIds);

        return new LeaderboardResponse(podium, entries, ranked.size(), page, pageSize, totalPages,
                currentRank, currentUser, scope, period, collegeScope, weeklyProgress(currentUserId, now),
                "10 XP per DSA solve and 2 XP per study task, awarded once per record. XP remains earned if a task is later reopened. Legacy lifetime XP is preserved; levels increase every 1,000 lifetime XP.");
    }

    private Instant periodStart(String period, Instant now) {
        if (period.equals("all-time")) return Instant.EPOCH;
        LocalDate today = now.atZone(APP_ZONE).toLocalDate();
        LocalDate start = period.equals("weekly")
                ? today.with(TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY))
                : today.withDayOfMonth(1);
        return start.atStartOfDay(APP_ZONE).toInstant();
    }

    private List<LeaderboardResponse.WeeklyPoint> weeklyProgress(String userId, Instant now) {
        LocalDate today = now.atZone(APP_ZONE).toLocalDate();
        LocalDate monday = today.with(TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
        Instant start = monday.atStartOfDay(APP_ZONE).toInstant();
        Instant weekEnd = monday.plusDays(7).atStartOfDay(APP_ZONE).toInstant();
        Instant end = now.isBefore(weekEnd) ? now : weekEnd;
        Map<LocalDate, Long> xpByDate = new HashMap<>();
        for (XpEvent event : xpEvents.findByUser_IdAndCreatedAtGreaterThanEqualAndCreatedAtLessThanOrderByCreatedAtAsc(
                userId, start, end)) {
            if (event.getCreatedAt() != null) {
                LocalDate date = event.getCreatedAt().atZone(APP_ZONE).toLocalDate();
                xpByDate.merge(date, (long) event.getPoints(), Long::sum);
            }
        }
        List<LeaderboardResponse.WeeklyPoint> points = new ArrayList<>();
        for (int offset = 0; offset < 7; offset++) {
            LocalDate date = monday.plusDays(offset);
            points.add(new LeaderboardResponse.WeeklyPoint(date, xpByDate.getOrDefault(date, 0L)));
        }
        return points;
    }

    private LeaderboardResponse.Entry toEntry(Candidate candidate, int rank, String currentUserId,
            Set<String> followedIds) {
        long progress = candidate.lifetimeXp() % XP_PER_LEVEL;
        return new LeaderboardResponse.Entry(candidate.userId(), candidate.username(), candidate.displayName(),
                candidate.college(), rank, candidate.rankXp(), candidate.lifetimeXp(), candidate.level(), progress,
                XP_PER_LEVEL, candidate.dsaSolved(), candidate.tasksCompleted(), candidate.studyMinutes(),
                candidate.userId().equals(currentUserId), followedIds.contains(candidate.userId()));
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private String cleanCollege(String value) {
        return value == null || value.isBlank() ? null : value.trim().replaceAll("\\s+", " ");
    }

    private record Candidate(String userId, String username, String displayName, String college,
            long rankXp, long lifetimeXp, int level, long dsaSolved, long tasksCompleted, long studyMinutes) { }
}
