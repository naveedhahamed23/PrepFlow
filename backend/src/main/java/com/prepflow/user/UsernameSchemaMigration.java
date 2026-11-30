package com.prepflow.user;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import java.util.List;

@Component
public class UsernameSchemaMigration implements ApplicationRunner {
    private final JdbcTemplate jdbc;

    public UsernameSchemaMigration(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        jdbc.execute("ALTER TABLE app_users ADD COLUMN IF NOT EXISTS username varchar(20)");
        jdbc.update("UPDATE app_users SET college = NULLIF(regexp_replace(btrim(college), '\\s+', ' ', 'g'), '') "
                + "WHERE college IS NOT NULL");
        jdbc.update("UPDATE app_users SET username = 'user_' || substr(md5(id), 1, 15) "
                + "WHERE username IS NULL OR btrim(username) = ''");
        jdbc.execute("ALTER TABLE app_users ALTER COLUMN username SET NOT NULL");
        jdbc.execute("CREATE UNIQUE INDEX IF NOT EXISTS ux_app_users_username_lower "
                + "ON app_users (lower(username)) WHERE username IS NOT NULL");
        refreshGeneratedUsernames();
    }

    private void refreshGeneratedUsernames() {
        List<LegacyHandle> legacyHandles = jdbc.query(
                "SELECT id, name FROM app_users WHERE username = 'user_' || substr(md5(id), 1, 15) ORDER BY id",
                (rs, row) -> new LegacyHandle(rs.getString("id"), rs.getString("name")));
        for (LegacyHandle legacy : legacyHandles) {
            String base = UsernamePolicy.normalize(legacy.name()).replaceAll("[^a-z0-9_]", "")
                    .replaceAll("_+", "_").replaceAll("^_+|_+$", "");
            if (base.length() < 3) base = "learner";
            String username = availableHandle(base, legacy.id());
            jdbc.update("UPDATE app_users SET username = ? WHERE id = ?", username, legacy.id());
        }
    }

    private String availableHandle(String base, String userId) {
        String trimmed = base.substring(0, Math.min(base.length(), 20));
        if (!isTaken(trimmed, userId)) return trimmed;

        String suffix = org.springframework.util.DigestUtils.md5DigestAsHex(userId.getBytes()).substring(0, 8);
        int attempt = 0;
        while (true) {
            String tail = attempt == 0 ? suffix : suffix.substring(0, 6) + Integer.toString(attempt, 36);
            int prefixLength = Math.min(base.length(), 19 - tail.length());
            String candidate = base.substring(0, Math.max(prefixLength, 1)) + "_" + tail;
            if (!isTaken(candidate, userId)) return candidate;
            attempt++;
        }
    }

    private boolean isTaken(String username, String userId) {
        Integer matches = jdbc.queryForObject(
                "SELECT COUNT(*) FROM app_users WHERE lower(username) = lower(?) AND id <> ?",
                Integer.class, username, userId);
        return matches != null && matches > 0;
    }

    private record LegacyHandle(String id, String name) { }
}
