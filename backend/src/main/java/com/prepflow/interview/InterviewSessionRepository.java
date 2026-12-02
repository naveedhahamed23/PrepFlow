package com.prepflow.interview;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InterviewSessionRepository extends JpaRepository<InterviewSession, String> {
    List<InterviewSession> findAllByOwner_IdOrderByUpdatedAtDesc(String ownerId);

    Optional<InterviewSession> findByIdAndOwner_Id(String id, String ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from InterviewSession s where s.id = :id and s.owner.id = :ownerId")
    Optional<InterviewSession> findOwnedForUpdate(@Param("id") String id, @Param("ownerId") String ownerId);
}
