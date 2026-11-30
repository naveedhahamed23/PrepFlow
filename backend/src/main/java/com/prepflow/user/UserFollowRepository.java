package com.prepflow.user;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserFollowRepository extends JpaRepository<UserFollow, String> {
    boolean existsByFollower_IdAndFollowing_Id(String followerId, String followingId);
    long deleteByFollower_IdAndFollowing_Id(String followerId, String followingId);
    List<UserFollow> findAllByFollower_Id(String followerId);

    @Query("select f.following.id from UserFollow f where f.follower.id = :followerId")
    List<String> findFollowingIds(@Param("followerId") String followerId);

    @Query("select f.following.id from UserFollow f where f.follower.id = :followerId "
            + "and f.following.id in :followingIds")
    List<String> findFollowingIds(@Param("followerId") String followerId,
            @Param("followingIds") Collection<String> followingIds);
}
