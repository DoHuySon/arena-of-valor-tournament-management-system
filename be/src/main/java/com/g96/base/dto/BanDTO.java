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
public class BanDTO {
    private Long id;
    private Long userId;
    private String userName;
    private String userAvatar;
    private Long refereeId;
    private String refereeName;
    private Long reportId;
    private Long tournamentId;
    private String tournamentName;
    private String scope; // TOURNAMENT_LEADER, ADMIN
    private String status; // ACTIVE, EXPIRED, REVOKED
    private LocalDateTime expireDate;
    private String description;
    private String banDurationText; // "1 tháng", "3 tháng", "45 ngày", "Vĩnh viễn"
    private String evidenceUrl;
    private LocalDateTime createdDate;
    private String createdBy;
    private LocalDateTime approvedDate;
    private Long approvedBy;
    private String approvedByName;
}
