package com.prepflow.planner;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface StudyTaskRepository extends JpaRepository<StudyTask, String> {
    List<StudyTask> findByUser_IdAndDueDateOrderByDoneAsc(String userId, LocalDate date);
    List<StudyTask> findByUser_IdAndDueDateGreaterThanOrderByDueDateAsc(String userId, LocalDate date);
    List<StudyTask> findAllByUser_Id(String userId);
    Optional<StudyTask> findByIdAndUser_Id(String id, String userId);

    @Query("select t.user.id as userId, count(t) as count from StudyTask t "
            + "where t.done = true group by t.user.id")
    List<UserCountProjection> countCompletedByUser();

    @Query("select t.user.id as userId, coalesce(sum(t.duration), 0) as minutes from StudyTask t "
            + "where t.done = true group by t.user.id")
    List<UserStudyMinutesProjection> sumCompletedMinutesByUser();

    interface UserCountProjection {
        String getUserId();
        long getCount();
    }

    interface UserStudyMinutesProjection {
        String getUserId();
        long getMinutes();
    }
}
