package com.prepflow.leaderboard;

import java.util.List;

public record LeaderboardResponse(
        List<Entry> topThree,
        List<Entry> entries,
        long totalUsers,
        int page,
        int pageSize,
        int totalPages,
        int currentUserRank,
        Entry currentUser,
        String scope,
        String period,
        String collegeScope,
        List<WeeklyPoint> weeklyProgress,
        String scoreFormula) {

    public record Entry(String userId, String username, String displayName, String college, int rank, long xp,
            long lifetimeXp, int level, long xpIntoLevel, int xpPerLevel, long dsaSolved,
            long tasksCompleted, long studyMinutes, boolean currentUser, boolean following) { }

    public record WeeklyPoint(java.time.LocalDate date, long xp) { }
}
