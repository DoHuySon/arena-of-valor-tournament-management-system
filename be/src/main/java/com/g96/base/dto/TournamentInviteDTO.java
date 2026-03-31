package com.g96.base.dto;

import java.time.LocalDateTime;

import com.g96.base.enums.InviteStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentInviteDTO {
    private Long id;
    private Long teamId;
    private String teamName;
    private String teamLogoUrl;
    private Long tournamentId;
    private String tournamentName;
    private InviteStatus status;
    private String message;
    private LocalDateTime createdAt;
    private LocalDateTime expiredAt;
    private LocalDateTime respondedAt;
    private TeamCaptainDTO invitedBy;
}
