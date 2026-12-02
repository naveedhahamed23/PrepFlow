package com.prepflow.aptitude;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

@Entity
@Table(
        name = "aptitude_attempt_questions",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_aptitude_attempt_question_order", columnNames = {"attempt_id", "question_order"}),
                @UniqueConstraint(name = "uk_aptitude_attempt_question", columnNames = {"attempt_id", "question_id"})
        },
        indexes = @Index(name = "idx_aptitude_attempt_question_attempt", columnList = "attempt_id")
)
public class AptitudeAttemptQuestion {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "attempt_id", nullable = false)
    private AptitudeTestAttempt attempt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false)
    private AptitudeQuestion question;

    @Column(name = "question_order", nullable = false)
    private int questionOrder;

    @Column(name = "selected_option", length = 1)
    private String selectedOption;

    @Column(name = "answered_at")
    private Instant answeredAt;

    public String getId() { return id; }
    public AptitudeTestAttempt getAttempt() { return attempt; }
    public void setAttempt(AptitudeTestAttempt attempt) { this.attempt = attempt; }
    public AptitudeQuestion getQuestion() { return question; }
    public void setQuestion(AptitudeQuestion question) { this.question = question; }
    public int getQuestionOrder() { return questionOrder; }
    public void setQuestionOrder(int questionOrder) { this.questionOrder = questionOrder; }
    public String getSelectedOption() { return selectedOption; }
    public void setSelectedOption(String selectedOption) { this.selectedOption = selectedOption; }
    public Instant getAnsweredAt() { return answeredAt; }
    public void setAnsweredAt(Instant answeredAt) { this.answeredAt = answeredAt; }
}
