package com.g96.base.model;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.g96.base.enums.TournamentStatus;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity

@Table(name = "tournaments")
public class Tournament {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private LocalDate ongoingStartDate;

    @Column(nullable = false)
    private LocalDate endDate;

    @ManyToOne
    @JoinColumn(name = "season_id")
    private Season season;

    @Column(length = 255)
    private String organizationUnit;

    @Column(length = 1000)
    private String bannerUrl;

    @Column(columnDefinition = "LONGTEXT", nullable = false)
    private String description;

    @Column(nullable = false)
    private Integer numberOfTeam;

    private String competitionLocation;

    private Long registrationFee;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TournamentStatus status;

    private LocalDateTime publishDate;

    private LocalDateTime registrationOpenDate; // Mở đăng ký (REGISTRATION_OPEN)

    private LocalDateTime registrationCloseDate; // Đóng đăng ký

    private LocalDateTime cancelledDate; // Ngày hủy giải (CANCELLED)

    private LocalDateTime requestDate;

    private String cancellationReason; // Lý do hủy giải

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_user_id")
    private User createdBy;

    @OneToMany(mappedBy = "tournament", fetch = FetchType.LAZY, cascade = { CascadeType.ALL }, orphanRemoval = true)
    private List<TournamentRegulation> regulations;

    @OneToMany(mappedBy = "tournament", fetch = FetchType.LAZY, cascade = { CascadeType.ALL }, orphanRemoval = true)
    private List<TournamentTimeline> timelines;

    @OneToMany(mappedBy = "tournament", fetch = FetchType.LAZY, cascade = { CascadeType.ALL }, orphanRemoval = true)
    private List<TournamentPrize> prizes;

    @OneToMany(mappedBy = "tournament", fetch = FetchType.LAZY, cascade = { CascadeType.ALL }, orphanRemoval = true)
    private List<TournamentRule> rule;

}
