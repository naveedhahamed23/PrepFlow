package com.prepflow.progression;

import com.prepflow.user.User;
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
@Table(name = "xp_events",
        uniqueConstraints = @UniqueConstraint(name = "uk_xp_event_source",
                columnNames = {"user_id", "source_type", "source_id"}),
        indexes = @Index(name = "idx_xp_events_user_created", columnList = "user_id, created_at"))
public class XpEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "source_type", nullable = false, length = 40)
    private String sourceType;

    @Column(name = "source_id", nullable = false, length = 100)
    private String sourceId;

    @Column(nullable = false)
    private int points;

    // Null is reserved for legacy activity whose exact timestamp was never saved.
    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    protected XpEvent() { }

    public XpEvent(User user, String sourceType, String sourceId, int points, Instant createdAt) {
        this.user = user;
        this.sourceType = sourceType;
        this.sourceId = sourceId;
        this.points = points;
        this.createdAt = createdAt;
    }

    public String getUserId() { return user.getId(); }
    public int getPoints() { return points; }
    public Instant getCreatedAt() { return createdAt; }
}
