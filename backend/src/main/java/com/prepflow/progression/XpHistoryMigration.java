package com.prepflow.progression;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class XpHistoryMigration implements ApplicationRunner {
    private final JdbcTemplate jdbc;

    public XpHistoryMigration(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        jdbc.update("INSERT INTO xp_events (id, user_id, source_type, source_id, points, created_at) "
                + "SELECT gen_random_uuid()::text, d.user_id, 'DSA_SOLVED', d.id, 10, "
                + "CASE WHEN d.solved_on IS NULL THEN NULL ELSE d.solved_on::timestamp AT TIME ZONE 'UTC' END "
                + "FROM dsa_problems d WHERE lower(d.status) = 'solved' "
                + "ON CONFLICT (user_id, source_type, source_id) DO NOTHING");
        jdbc.update("INSERT INTO xp_events (id, user_id, source_type, source_id, points, created_at) "
                + "SELECT gen_random_uuid()::text, t.user_id, 'STUDY_TASK_COMPLETED', t.id, 2, "
                + "min(a.created_at) FROM study_task t LEFT JOIN activities a "
                + "ON a.user_id = t.user_id AND a.type = 'STUDY_TASK_COMPLETED' "
                + "AND a.metadata = 'taskId=' || t.id WHERE t.done = true "
                + "GROUP BY t.id, t.user_id "
                + "ON CONFLICT (user_id, source_type, source_id) DO NOTHING");
        jdbc.update("UPDATE app_users u SET xp = GREATEST(COALESCE(u.xp, 0), COALESCE(("
                + "SELECT sum(e.points) FROM xp_events e WHERE e.user_id = u.id), 0)), "
                + "level = (GREATEST(COALESCE(u.xp, 0), COALESCE(("
                + "SELECT sum(e.points) FROM xp_events e WHERE e.user_id = u.id), 0)) / 1000) + 1");
    }
}
