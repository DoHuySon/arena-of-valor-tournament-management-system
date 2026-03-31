package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentRecommendationDTO {
    private Long id; // Tournament ID
    private Long tournamentId; // Duplicate for backward compatibility
    private String title;
    private String bannerUrl;
    private String status; // Tournament status
    private LocalDateTime registrationCloseDate;
    private String competitionLocation;

    // For complete teams
    private String totalPrize;
    private Integer registeredTeams;
    private Integer maxTeams;
    private Integer numberOfTeam; // Same as maxTeams for frontend compatibility

    // For incomplete teams
    private Long soloPlayerCount;
}
