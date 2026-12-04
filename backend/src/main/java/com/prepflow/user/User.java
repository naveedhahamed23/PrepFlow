package com.prepflow.user;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "app_users", uniqueConstraints = @UniqueConstraint(columnNames = "email"))
public class User {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private String id;
    @Column(nullable = false) private String name;
    @Column(length = 20) private String username;
    @Column(nullable = false, unique = true) private String email;
    @Column private String password;
    @Column(name = "email_verified", nullable = false, columnDefinition = "boolean default false")
    private boolean emailVerified = false;
    private String role = "Student";
    @Column(length = 120) private String college;
    private String branch;
    @Column(name = "study_year") private String year;
    private Integer xp = 0;
    private Integer level = 1;
    private Integer streak = 0;
    private Instant joinedOn = Instant.now();

    public String getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = UsernamePolicy.normalize(username); }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email.toLowerCase().trim(); }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public boolean isEmailVerified() { return emailVerified; }
    public void setEmailVerified(boolean emailVerified) { this.emailVerified = emailVerified; }
    public String getRole() { return role; }
    public String getCollege() { return college; }
    public void setCollege(String college) {
        this.college = college == null || college.isBlank()
                ? null : college.trim().replaceAll("\\s+", " ");
    }
    public String getBranch() { return branch; }
    public void setBranch(String branch) { this.branch = branch; }
    public String getYear() { return year; }
    public void setYear(String year) { this.year = year; }
    public Integer getXp() { return xp; }
    public void awardXp(int points) {
        if (points <= 0) throw new IllegalArgumentException("XP awards must be positive.");
        this.xp = Math.addExact(xp == null ? 0 : xp, points);
        this.level = (this.xp / 1000) + 1;
    }
    public void synchronizeProgression(int totalXp) {
        this.xp = Math.max(0, totalXp);
        this.level = (this.xp / 1000) + 1;
    }
    public Integer getLevel() { return level; }
    public Integer getStreak() { return streak; }
    public Instant getJoinedOn() { return joinedOn; }
}
