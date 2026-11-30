package com.prepflow.leaderboard;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/leaderboard")
public class LeaderboardController {
    private final LeaderboardService leaderboard;

    public LeaderboardController(LeaderboardService leaderboard) {
        this.leaderboard = leaderboard;
    }

    @GetMapping
    public LeaderboardResponse getLeaderboard(@AuthenticationPrincipal String userId,
            @RequestParam(defaultValue = "global") String scope,
            @RequestParam(defaultValue = "all-time") String period,
            @RequestParam(defaultValue = "xp") String sort,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int pageSize) {
        return leaderboard.getLeaderboard(userId, scope, period, sort, page, pageSize);
    }
}
