package com.g96.base.model;

import java.time.LocalDateTime;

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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "tournament_feedbacks", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"user_id", "tournament_id"})
})
public class TournamentFeedback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tournament_id", nullable = false)
    private Tournament tournament;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tournament_registration_id", nullable = false)
    private TournamentRegistration tournamentRegistration;

    @Column(nullable = false)
    private String teamName;

    @Column(nullable = false)
    private String playerName;

    // Overall rating (1-5)
    @Column(nullable = false)
    private Integer overallRating;

    // Detailed ratings (1-5)
    @Column(nullable = false)
    private Integer organizationRating; // Tổ chức & vận hành

    @Column(nullable = false)
    private Integer systemRating; // Hệ thống quản lý & website

    @Column(nullable = false)
    private Integer prizeRating; // Giải thưởng

    @Column(nullable = false)
    private Integer experienceRating; // Trải nghiệm thi đấu

    // Feedback text
    @Column(columnDefinition = "TEXT")
    private String comments;

    @Column(nullable = false)
    private LocalDateTime submittedAt;

    // Token for one-time access (hashed)
    @Column(unique = true, length = 64)
    private String feedbackToken;

    @Column(nullable = false)
    @Builder.Default
    private Boolean isViewed = false; // Đã xem lại feedback của mình chưa
}
