package com.g96.base.dto.referee;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TeamCheckInDTO {
    private Long registrationId;
    private Long teamId;
    private String teamName;
    private String teamLogo;
    private Long tournamentId;
    private String tournamentTitle;
    private String registrationStatus;
    private Integer memberCount;
    private Integer bannedCount;
    private String checkInStatus;
    private LocalDateTime checkInTime;
    private Long checkInBy;
    private String checkInByName;
    private String disqualifyReason;
}
