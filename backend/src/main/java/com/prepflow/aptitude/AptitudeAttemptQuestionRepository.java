package com.prepflow.aptitude;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AptitudeAttemptQuestionRepository extends JpaRepository<AptitudeAttemptQuestion, String> {
    List<AptitudeAttemptQuestion> findAllByAttempt_IdOrderByQuestionOrderAsc(String attemptId);
    Optional<AptitudeAttemptQuestion> findByAttempt_IdAndQuestion_Id(String attemptId, String questionId);
    List<AptitudeAttemptQuestion> findAllByAttempt_User_IdAndAttempt_StatusIn(
            String userId,
            Collection<AptitudeAttemptStatus> statuses
    );
}
