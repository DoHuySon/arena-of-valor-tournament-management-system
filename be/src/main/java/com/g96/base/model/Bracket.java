package com.g96.base.model;

import java.time.LocalDateTime;
import java.util.List;

import com.g96.base.enums.AutoPublishStatus;
import com.g96.base.enums.BracketStatus;
import com.g96.base.enums.SeriesType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.EqualsAndHashCode;

@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "brackets")
public class Bracket {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tournament_id")
    private Tournament tournament;

    @OneToMany(mappedBy = "bracket", fetch = FetchType.LAZY)
    private List<BracketRound> rounds;

    @OneToMany(mappedBy = "bracket", fetch = FetchType.LAZY)
    private List<BracketVersion> versions;

    private String name;
    @Enumerated(EnumType.STRING)
    private SeriesType format;

    @Enumerated(EnumType.STRING)
    private BracketStatus status;

    private Long bracketVersionId;

    private Long scheduleVersionId;

    private Boolean isBracketPublished;

    @Builder.Default
    private Boolean isLockedBracketVersion = false;
    private Boolean isSchedulePublished;

    private LocalDateTime bracketAutoPublishAt;
    private LocalDateTime scheduleAutoPublishAt;

    private LocalDateTime lastBracketAutoPublishAttemptAt;
    private LocalDateTime lastScheduleAutoPublishAttemptAt;

    private AutoPublishStatus bracketAutoPublishStatus;
    private AutoPublishStatus scheduleAutoPublishStatus;

    private String bracketAutoPublishMessage;
    private String scheduleAutoPublishMessage;
    private Integer totalRounds;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
