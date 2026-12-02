package com.prepflow.aptitude;

import java.util.Collection;
import java.util.List;
import java.util.Set;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AptitudeTestAttemptRepository extends JpaRepository<AptitudeTestAttempt, String> {
    List<AptitudeTestAttempt> findAllByUser_IdAndStatusInOrderBySubmittedAtDesc(
            String userId,
            Collection<AptitudeAttemptStatus> statuses
    );

    List<AptitudeTestAttempt> findAllByUser_IdAndStatusOrderByExpiresAtAsc(
            String userId,
            AptitudeAttemptStatus status
    );

    List<AptitudeTestAttempt> findAllByUser_IdAndTopic_IdAndStatusOrderByExpiresAtAsc(
            String userId,
            String topicId,
            AptitudeAttemptStatus status
    );

    List<AptitudeTestAttempt> findAllByUser_IdAndTopic_IdAndStatusInOrderBySubmittedAtDesc(
            String userId,
            String topicId,
            Collection<AptitudeAttemptStatus> statuses
    );

    List<AptitudeTestAttempt> findAllByUser_IdAndTopic_Category_IdAndStatusInOrderBySubmittedAtDesc(
            String userId,
            String categoryId,
            Collection<AptitudeAttemptStatus> statuses
    );

    java.util.Optional<AptitudeTestAttempt> findByIdAndUser_Id(String id, String userId);

    java.util.Optional<AptitudeTestAttempt> findFirstByUser_IdAndTopic_IdAndStatusOrderByStartedAtDesc(
            String userId,
            String topicId,
            AptitudeAttemptStatus status
    );

    @Query("""
            select a.questionSetKey
            from AptitudeTestAttempt a
            where a.user.id = :userId
              and a.topic.id = :topicId
              and a.requestedDifficulty = :difficulty
              and a.questionCount = :questionCount
            """)
    Set<String> findUsedQuestionSets(
            @Param("userId") String userId,
            @Param("topicId") String topicId,
            @Param("difficulty") AptitudeTestDifficulty difficulty,
            @Param("questionCount") int questionCount
    );

    @Query("""
            select count(distinct a.topic.id)
            from AptitudeTestAttempt a
            where a.user.id = :userId
              and a.topic.category.id = :categoryId
              and a.status in :statuses
            """)
    long countDistinctTopicsForCategory(
            @Param("userId") String userId,
            @Param("categoryId") String categoryId,
            @Param("statuses") Collection<AptitudeAttemptStatus> statuses
    );
}
