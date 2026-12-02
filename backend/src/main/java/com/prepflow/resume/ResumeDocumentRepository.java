package com.prepflow.resume;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResumeDocumentRepository extends JpaRepository<ResumeDocument, String> {
    List<ResumeDocument> findAllByOwner_IdOrderByUpdatedAtDesc(String ownerId);
    Optional<ResumeDocument> findByIdAndOwner_Id(String id, String ownerId);
}
