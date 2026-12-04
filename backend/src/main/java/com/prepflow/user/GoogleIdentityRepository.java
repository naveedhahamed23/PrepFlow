package com.prepflow.user;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GoogleIdentityRepository extends JpaRepository<GoogleIdentity, String> {
    Optional<GoogleIdentity> findBySubject(String subject);
    boolean existsByUser_Id(String userId);
}
