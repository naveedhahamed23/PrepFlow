package com.prepflow.aptitude;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AptitudeQuestionRepository extends JpaRepository<AptitudeQuestion, String> {
    List<AptitudeQuestion> findAllBySeedKeyIn(Collection<String> seedKeys);
    List<AptitudeQuestion> findAllByTopic_IdAndDifficulty(String topicId, AptitudeQuestionDifficulty difficulty);
    List<AptitudeQuestion> findAllByTopic_Id(String topicId);
    long countByTopic_IdAndDifficulty(String topicId, AptitudeQuestionDifficulty difficulty);
    long countByTopic_Id(String topicId);

    @Query("""
            select q.topic.id, q.difficulty, count(q)
            from AptitudeQuestion q
            where q.topic.category.id = :categoryId
            group by q.topic.id, q.difficulty
            """)
    List<Object[]> countByCategoryGroupedByTopicAndDifficulty(@Param("categoryId") String categoryId);
}
