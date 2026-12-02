package com.prepflow.aptitude;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AptitudeCatalogTopicRepository extends JpaRepository<AptitudeCatalogTopic, String> {
    List<AptitudeCatalogTopic> findAllByCategory_IdOrderBySortOrderAsc(String categoryId);
    long countByCategory_Id(String categoryId);
}
