package com.g96.base.dto.referee;

import java.time.LocalDate;
import java.time.LocalTime;

import com.g96.base.enums.MatchStatus;
import com.g96.base.enums.ScheduleStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RefereeMatchDTO {
    private Long matchId;
    private Long scheduleId;
    private String tournamentTitle;
    private String teamAName;
    private String teamBName;
    private Long teamAId;
    private Long teamBId;
    private Long teamARegistrationId;
    private Long teamBRegistrationId;
    private String teamALogo;
    private String teamBLogo;
    private LocalDate matchDate;
    private LocalTime startTime;
    private LocalTime endTime;
    private String venueName;
    private String venueAddress;
    private MatchStatus matchStatus;
    private ScheduleStatus scheduleStatus;
    private Integer roundNumber;
    private String roundName;
    private Long bracketRoundId;
    private Long winnerId;
    private String winnerName;
    private Integer scoreA;
    private Integer scoreB;
    private Boolean isBye;
    private Boolean teamACheckedIn;
    private Boolean teamBCheckedIn;
    private String teamACheckInStatus;  // PENDING, CHECKED_IN, DISQUALIFIED
    private String teamBCheckInStatus;  // PENDING, CHECKED_IN, DISQUALIFIED
}
