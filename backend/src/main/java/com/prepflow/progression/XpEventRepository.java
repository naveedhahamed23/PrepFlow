package com.prepflow.progression;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface XpEventRepository extends JpaRepository<XpEvent, String> {
    boolean existsByUser_IdAndSourceTypeAndSourceId(String userId, String sourceType, String sourceId);

    @Query("select e.user.id as userId, sum(e.points) as points from XpEvent e "
            + "where e.createdAt >= :start and e.createdAt < :end group by e.user.id")
    List<UserXpProjection> sumXpByUserBetween(@Param("start") Instant start, @Param("end") Instant end);

    List<XpEvent> findByUser_IdAndCreatedAtGreaterThanEqualAndCreatedAtLessThanOrderByCreatedAtAsc(
            String userId, Instant start, Instant end);

    @Query("select e.user.id as userId, sum(e.points) as points from XpEvent e group by e.user.id")
    List<UserXpProjection> sumLifetimeXpByUser();

    interface UserXpProjection {
        String getUserId();
        long getPoints();
    }
}
