package com.prepflow.interview;

import com.prepflow.user.User;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "interview_sessions", indexes = {
        @Index(name = "idx_interview_owner_updated", columnList = "owner_id, updated_at")
})
public class InterviewSession {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, length = 40)
    private String type;

    @Column(name = "custom_type", length = 100)
    private String customType;

    @Column(nullable = false, length = 120)
    private String topic;

    @Column(name = "custom_topic", length = 160)
    private String customTopic;

    @Column(nullable = false, length = 20)
    private String difficulty;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(nullable = false, length = 12)
    private String mode;

    @Column(nullable = false, length = 12)
    private String language;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private InterviewSessionStatus status = InterviewSessionStatus.ACTIVE;

    @Column(name = "transcript_json", nullable = false, columnDefinition = "TEXT")
    private String transcriptJson = "[]";

    @Column(name = "evaluation_json", columnDefinition = "TEXT")
    private String evaluationJson;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "running_since")
    private Instant runningSince;

    @Column(name = "elapsed_seconds", nullable = false)
    private int elapsedSeconds;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public String getId() { return id; }
    public User getOwner() { return owner; }
    public void setOwner(User owner) { this.owner = owner; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getCustomType() { return customType; }
    public void setCustomType(String customType) { this.customType = customType; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getCustomTopic() { return customTopic; }
    public void setCustomTopic(String customTopic) { this.customTopic = customTopic; }
    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }
    public int getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(int durationMinutes) { this.durationMinutes = durationMinutes; }
    public String getMode() { return mode; }
    public void setMode(String mode) { this.mode = mode; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public InterviewSessionStatus getStatus() { return status; }
    public void setStatus(InterviewSessionStatus status) { this.status = status; }
    public String getTranscriptJson() { return transcriptJson; }
    public void setTranscriptJson(String transcriptJson) { this.transcriptJson = transcriptJson; }
    public String getEvaluationJson() { return evaluationJson; }
    public void setEvaluationJson(String evaluationJson) { this.evaluationJson = evaluationJson; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
    public Instant getRunningSince() { return runningSince; }
    public void setRunningSince(Instant runningSince) { this.runningSince = runningSince; }
    public int getElapsedSeconds() { return elapsedSeconds; }
    public void setElapsedSeconds(int elapsedSeconds) { this.elapsedSeconds = elapsedSeconds; }
}
