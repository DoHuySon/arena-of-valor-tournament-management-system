package com.g96.base.dto;

import java.time.LocalDateTime;

import com.g96.base.enums.AuditAction;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchAuditLogDTO {
    private Long id;
    private Long matchId;
    private String matchInfo; // Format: "TeamA vs TeamB - Round X"
    private Long userId;
    private String userName;
    private String userAvatar;
    private String actorName;
    private String actorRole;
    private AuditAction action;
    private String actionDescription;
    private String reason;
    private LocalDateTime timestamp;
    private Long reportId;
    private Long matchResultId;
    private Long tournamentId;
    private String tournamentTitle;
}

