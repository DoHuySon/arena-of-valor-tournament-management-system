package com.g96.base.model;

import java.time.LocalDateTime;
import java.util.Set;

import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "tournament_team_recruiting")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TournamentTeamRecruiting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "tournament_id", nullable = false)
    private Tournament tournament;

    @ManyToOne
    @JoinColumn(name = "team_id", nullable = false)
    private Team team;

    @Column(nullable = false)
    private Boolean isRecruiting;

    @jakarta.persistence.Convert(converter = com.g96.base.util.converter.PositionSetConverter.class)
    @Column(name = "positions_needed", columnDefinition = "TEXT")
    private Set<com.g96.base.enums.Position> positionsNeeded;

    @Column(columnDefinition = "TEXT")
    private String description;

    private LocalDateTime updatedAt;
}
