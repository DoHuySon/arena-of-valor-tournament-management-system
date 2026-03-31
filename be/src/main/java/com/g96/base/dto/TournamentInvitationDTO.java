package com.g96.base.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentInvitationDTO {
    private Long id;
    private Long teamId;
    private String teamName;
    private Long tournamentId;
    private String tournamentName;
    private Long userId;
    private String userName;
    private String status; // PENDING, ACCEPTED, REJECTED, EXPIRED
    private LocalDateTime sentDate;
    private LocalDateTime expiredDate;
    private String invitedBy; 
}
