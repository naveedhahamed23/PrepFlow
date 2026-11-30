package com.prepflow.user;
import java.util.Optional;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

public interface UserRepository extends JpaRepository<User, String> {
    Optional<User> findByEmail(String email);
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByUsernameIgnoreCase(String username);
    List<User> findTop10ByUsernameContainingIgnoreCaseOrderByUsernameAsc(String username);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> findByIdForUpdate(@Param("id") String id);

    @Query("select u.id as id, u.username as username, u.name as displayName, u.college as college, "
            + "u.xp as xp, u.level as level from User u")
    List<LeaderboardProfileProjection> findLeaderboardProfiles();

    interface LeaderboardProfileProjection {
        String getId();
        String getUsername();
        String getDisplayName();
        String getCollege();
        Integer getXp();
        Integer getLevel();
    }
}
