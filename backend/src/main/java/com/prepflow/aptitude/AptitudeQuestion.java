package com.prepflow.aptitude;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.util.LinkedHashMap;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(
        name = "aptitude_questions",
        uniqueConstraints = @UniqueConstraint(name = "uk_aptitude_question_seed_key", columnNames = "seed_key"),
        indexes = {
                @Index(name = "idx_aptitude_question_topic_difficulty", columnList = "topic_id, difficulty"),
                @Index(name = "idx_aptitude_question_topic", columnList = "topic_id")
        }
)
public class AptitudeQuestion {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "seed_key", nullable = false, length = 160)
    private String seedKey;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "topic_id", nullable = false)
    private AptitudeCatalogTopic topic;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private AptitudeQuestionDifficulty difficulty;

    @Column(name = "question_text", nullable = false, columnDefinition = "text")
    private String questionText;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(
            name = "aptitude_question_options",
            joinColumns = @JoinColumn(name = "question_id"),
            uniqueConstraints = @UniqueConstraint(
                    name = "uk_aptitude_question_option_key",
                    columnNames = {"question_id", "option_key"}
            )
    )
    @MapKeyColumn(name = "option_key", nullable = false, length = 1)
    @Column(name = "option_text", nullable = false, columnDefinition = "text")
    private Map<String, String> options = new LinkedHashMap<>();

    @Column(name = "correct_option", nullable = false, length = 1)
    private String correctOption;

    @Column(nullable = false, columnDefinition = "text")
    private String explanation;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "metadata", columnDefinition = "jsonb")
    private Map<String, Object> metadata;

    public String getId() { return id; }
    public String getSeedKey() { return seedKey; }
    public void setSeedKey(String seedKey) { this.seedKey = seedKey; }
    public AptitudeCatalogTopic getTopic() { return topic; }
    public void setTopic(AptitudeCatalogTopic topic) { this.topic = topic; }
    public AptitudeQuestionDifficulty getDifficulty() { return difficulty; }
    public void setDifficulty(AptitudeQuestionDifficulty difficulty) { this.difficulty = difficulty; }
    public String getQuestionText() { return questionText; }
    public void setQuestionText(String questionText) { this.questionText = questionText; }
    public Map<String, String> getOptions() { return options; }
    public void setOptions(Map<String, String> options) { this.options = new LinkedHashMap<>(options); }
    public String getCorrectOption() { return correctOption; }
    public void setCorrectOption(String correctOption) { this.correctOption = correctOption; }
    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }
    public Map<String, Object> getMetadata() { return metadata; }
    public void setMetadata(Map<String, Object> metadata) { this.metadata = metadata; }
}
