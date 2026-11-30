package com.prepflow.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import org.hibernate.annotations.Check;
import java.time.Instant;

@Entity
@Check(constraints = "follower_id <> following_id")
@Table(name = "user_follows", uniqueConstraints = @UniqueConstraint(
        name = "uk_user_follow_pair", columnNames = {"follower_id", "following_id"}))
public class UserFollow {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "follower_id", nullable = false)
    private User follower;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "following_id", nullable = false)
    private User following;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected UserFollow() { }

    public UserFollow(User follower, User following) {
        this.follower = follower;
        this.following = following;
    }
}
