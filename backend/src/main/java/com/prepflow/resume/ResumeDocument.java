package com.prepflow.resume;

import com.prepflow.user.User;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "resume_documents", indexes = {
        @Index(name = "idx_resume_owner_updated", columnList = "owner_id, updated_at")
})
public class ResumeDocument {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(nullable = false, length = 24)
    private String template = "modern";

    @Column(name = "data_json", nullable = false, columnDefinition = "text")
    private String dataJson;

    @Column(name = "analysis_json", columnDefinition = "text")
    private String analysisJson;

    @Column(name = "analysis_at")
    private Instant analysisAt;

    @Column(name = "original_file_name", length = 255)
    private String originalFileName;

    @Column(name = "original_pdf", columnDefinition = "bytea")
    private byte[] originalPdf;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    void touch() {
        updatedAt = Instant.now();
    }

    public String getId() { return id; }
    public User getOwner() { return owner; }
    public void setOwner(User owner) { this.owner = owner; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getTemplate() { return template; }
    public void setTemplate(String template) { this.template = template; }
    public String getDataJson() { return dataJson; }
    public void setDataJson(String dataJson) { this.dataJson = dataJson; }
    public String getAnalysisJson() { return analysisJson; }
    public void setAnalysisJson(String analysisJson) { this.analysisJson = analysisJson; }
    public Instant getAnalysisAt() { return analysisAt; }
    public void setAnalysisAt(Instant analysisAt) { this.analysisAt = analysisAt; }
    public String getOriginalFileName() { return originalFileName; }
    public void setOriginalFileName(String originalFileName) { this.originalFileName = originalFileName; }
    public byte[] getOriginalPdf() { return originalPdf; }
    public void setOriginalPdf(byte[] originalPdf) { this.originalPdf = originalPdf; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
