package com.prepflow.aptitude;

import com.prepflow.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(
        name = "aptitude_test_attempts",
        indexes = {
                @Index(name = "idx_aptitude_attempt_user_started", columnList = "user_id, started_at"),
                @Index(name = "idx_aptitude_attempt_user_topic", columnList = "user_id, topic_id")
        }
)
public class AptitudeTestAttempt {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "topic_id", nullable = false)
    private AptitudeCatalogTopic topic;

    @Enumerated(EnumType.STRING)
    @Column(name = "requested_difficulty", nullable = false, length = 12)
    private AptitudeTestDifficulty requestedDifficulty;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private AptitudeAttemptStatus status = AptitudeAttemptStatus.IN_PROGRESS;

    @Column(name = "question_count", nullable = false)
    private int questionCount;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "question_set_key", nullable = false, length = 2048)
    private String questionSetKey;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "submitted_at")
    private Instant submittedAt;

    @Column(name = "correct_answers", nullable = false)
    private int correctAnswers;

    @Column(name = "incorrect_answers", nullable = false)
    private int incorrectAnswers;

    @Column(name = "unanswered_questions", nullable = false)
    private int unansweredQuestions;

    @Column(nullable = false)
    private int accuracy;

    @Column(name = "elapsed_seconds", nullable = false)
    private int elapsedSeconds;

    public String getId() { return id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public AptitudeCatalogTopic getTopic() { return topic; }
    public void setTopic(AptitudeCatalogTopic topic) { this.topic = topic; }
    public AptitudeTestDifficulty getRequestedDifficulty() { return requestedDifficulty; }
    public void setRequestedDifficulty(AptitudeTestDifficulty requestedDifficulty) { this.requestedDifficulty = requestedDifficulty; }
    public AptitudeAttemptStatus getStatus() { return status; }
    public void setStatus(AptitudeAttemptStatus status) { this.status = status; }
    public int getQuestionCount() { return questionCount; }
    public void setQuestionCount(int questionCount) { this.questionCount = questionCount; }
    public int getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(int durationMinutes) { this.durationMinutes = durationMinutes; }
    public String getQuestionSetKey() { return questionSetKey; }
    public void setQuestionSetKey(String questionSetKey) { this.questionSetKey = questionSetKey; }
    public Instant getStartedAt() { return startedAt; }
    public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
    public Instant getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(Instant submittedAt) { this.submittedAt = submittedAt; }
    public int getCorrectAnswers() { return correctAnswers; }
    public void setCorrectAnswers(int correctAnswers) { this.correctAnswers = correctAnswers; }
    public int getIncorrectAnswers() { return incorrectAnswers; }
    public void setIncorrectAnswers(int incorrectAnswers) { this.incorrectAnswers = incorrectAnswers; }
    public int getUnansweredQuestions() { return unansweredQuestions; }
    public void setUnansweredQuestions(int unansweredQuestions) { this.unansweredQuestions = unansweredQuestions; }
    public int getAccuracy() { return accuracy; }
    public void setAccuracy(int accuracy) { this.accuracy = accuracy; }
    public int getElapsedSeconds() { return elapsedSeconds; }
    public void setElapsedSeconds(int elapsedSeconds) { this.elapsedSeconds = elapsedSeconds; }
}
