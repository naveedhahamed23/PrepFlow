package com.prepflow.aptitude;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AptitudeCategoryRepository extends JpaRepository<AptitudeCategory, String> {
    List<AptitudeCategory> findAllByOrderBySortOrderAsc();
}
