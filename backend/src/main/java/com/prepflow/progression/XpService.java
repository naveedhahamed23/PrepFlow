package com.prepflow.progression;

import com.prepflow.activity.ActivityType;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class XpService {
    public static final int DSA_SOLVE_XP = 10;
    public static final int COMPLETED_STUDY_TASK_XP = 2;

    private final UserRepository users;
    private final XpEventRepository events;

    public XpService(UserRepository users, XpEventRepository events) {
        this.users = users;
        this.events = events;
    }

    @Transactional
    public void awardDsaSolve(String userId, String problemId) {
        award(userId, ActivityType.DSA_SOLVED, problemId, DSA_SOLVE_XP);
    }

    @Transactional
    public void awardCompletedStudyTask(String userId, String taskId) {
        award(userId, ActivityType.STUDY_TASK_COMPLETED, taskId, COMPLETED_STUDY_TASK_XP);
    }

    private void award(String userId, ActivityType type, String sourceId, int points) {
        User user = users.findByIdForUpdate(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
        if (events.existsByUser_IdAndSourceTypeAndSourceId(userId, type.name(), sourceId)) return;

        events.save(new XpEvent(user, type.name(), sourceId, points, Instant.now()));
        user.awardXp(points);
    }
}
