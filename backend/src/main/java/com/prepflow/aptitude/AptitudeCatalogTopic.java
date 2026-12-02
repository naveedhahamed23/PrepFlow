package com.prepflow.aptitude;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
        name = "aptitude_catalog_topics",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_aptitude_topic_category_slug",
                columnNames = {"category_id", "slug"}
        ),
        indexes = @Index(name = "idx_aptitude_topic_category_order", columnList = "category_id, sort_order")
)
public class AptitudeCatalogTopic {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "category_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_aptitude_topic_category")
    )
    private AptitudeCategory category;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(nullable = false, length = 140)
    private String slug;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public String getId() { return id; }
    public AptitudeCategory getCategory() { return category; }
    public void setCategory(AptitudeCategory category) { this.category = category; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
