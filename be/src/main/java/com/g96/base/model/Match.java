package com.g96.base.model;

import java.time.LocalDateTime;
import java.util.List;

import com.g96.base.enums.MatchFinishType;
import com.g96.base.enums.MatchStatus;
import com.g96.base.enums.NextSlot;
import com.g96.base.enums.SeriesType;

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
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "matches")
public class Match {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bracket_round_id", nullable = false)
    private BracketRound bracketRound;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "team_a_id")
    private TournamentRegistration teamA;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "team_b_id")
    private TournamentRegistration teamB;

    @Enumerated(EnumType.STRING)
    private MatchStatus status;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "winner_id")
    private TournamentRegistration winner;

    private Integer matchOrder;
    private Integer scoreTeamA;
    private Integer scoreTeamB;

    @Enumerated(EnumType.STRING)
    private MatchFinishType finishType;

    @OneToMany(mappedBy = "parentMatch", fetch = FetchType.LAZY)
    private List<MatchRelation> childRelations;

    @OneToMany(mappedBy = "match", fetch = FetchType.LAZY)
    private List<MatchSchedule> matchSchedules;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tournament_referee_id")
    private TournamentReferee referee;

    @Enumerated(EnumType.STRING)
    private NextSlot nextSlot;

    @Enumerated(EnumType.STRING)
    private SeriesType format;

    private boolean isBye;
    private boolean isPlaceholder;
    private boolean isThirdPlace;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
