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
public class UpcomingMatchDTO {
    private Long matchId;
    private Long tournamentId;
    private String tournamentName;
    private String opponentName;
    private String opponentLogo;
    private LocalDateTime matchTime;
    private String matchLocation;
    private String round;
    private String matchFormat;

    // New fields for TeamDetails
    private Long team1Id;
    private String team1Name;
    private String team1Logo;
    private Long team2Id;
    private String team2Name;
    private String team2Logo;
    private String roundName;
    private LocalDateTime scheduledTime;
    private java.util.List<RosterMemberDTO> roster;
}
