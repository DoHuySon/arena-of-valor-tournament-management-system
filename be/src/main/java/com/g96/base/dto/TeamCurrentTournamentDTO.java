package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeamCurrentTournamentDTO {
    private Long tournamentId;
    private String tournamentTitle;
    private String tournamentBanner;
    private LocalDate tournamentStartDate;
    private LocalDate tournamentEndDate;
    private LocalDateTime registrationCloseDate;
    private String registrationStatus;
    private String tournamentStatus; // Tournament status (e.g., REGISTRATION_OPEN, ONGOING, FINISHED)
    private String competitionLocation;

    // Contextual notification message
    private String notificationMessage;

    // Next match info (for CONFIRMED status)
    private Long nextMatchId;
    private String nextOpponentName;
    private LocalDateTime nextMatchTime;
    private String nextMatchLocation;
}
