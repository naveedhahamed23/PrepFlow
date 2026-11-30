package com.prepflow.dsa;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface DsaProblemRepository extends JpaRepository<DsaProblem, String> {

    List<DsaProblem> findAllByUser_IdOrderByTitleAsc(String userId);

    Optional<DsaProblem> findByIdAndUser_Id(String id, String userId);

    Optional<DsaProblem> findByUser_IdAndUrl(String userId, String url);

    @Query("select d.user.id as userId, count(d) as count from DsaProblem d "
            + "where lower(d.status) = 'solved' group by d.user.id")
    List<UserCountProjection> countSolvedByUser();

    interface UserCountProjection {
        String getUserId();
        long getCount();
    }
}
