package com.g96.base.dto;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import com.g96.base.dto.match.TeamInfoDTO;
import com.g96.base.enums.MatchFinishType;
import com.g96.base.enums.MatchStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for global match results across all tournaments.
 * Extends MatchResultDTO with tournament information for efficient querying.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GlobalMatchResultDTO {
    // Match information
    private Long matchId;
    private String roundName;
    private Integer roundNumber;
    private Integer matchOrder;

    // Team info
    private TeamInfoDTO teamA;
    private TeamInfoDTO teamB;

    // Scores
    private Integer scoreA;
    private Integer scoreB;

    // Winner
    private Long winnerId;
    private String winnerName;

    // Match status
    private MatchStatus status;
    private String statusDisplay;
    private String format;
    private LocalDateTime scheduledTime;
    private LocalDateTime actualStartTime;
    private LocalDateTime actualEndTime;

    // Special flags
    private boolean isBye;
    private boolean isThirdPlace;

    // Outcomes
    private MatchFinishType outcomeA;
    private MatchFinishType outcomeB;

    // Tournament information (enriched)
    private Long tournamentId;
    private String tournamentName;
    private String tournamentStatus;

    @Builder.Default
    private List<String> warnings = Collections.emptyList();

    @Builder.Default
    private List<String> errors = Collections.emptyList();
}
