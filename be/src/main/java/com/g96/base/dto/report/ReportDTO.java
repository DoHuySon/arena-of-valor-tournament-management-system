package com.g96.base.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReportDTO {
    private Long id;
    private Long userId;
    private String userName;
    private String userAvatar;
    private Long refereeId;
    private String refereeName;
    private Long tournamentRegistrationId;
    private String teamName;
    private Long matchId;
    private String matchInfo;
    private Long tournamentId;
    private String tournamentTitle;
    private String type;
    private String reason;
    private String evidenceUrl;
    private String createdDate;
    private String status;
    
    // Tournament Leader review info
    private Boolean tournamentLeaderReviewed;
    private String tournamentLeaderReviewedDate;
    private String tournamentLeaderReviewedByName;
    private String tournamentLeaderComment;
    
    // Escalation info
    private Boolean escalatedToAdmin;
    private String escalatedDate;
    private String escalationReason;
    
    // Admin review info
    private Boolean adminReviewed;
    private String adminReviewedDate;
    private String adminReviewedByName;
    private String adminComment;
    
    // Ban info
    private Long banId;
    private String banScope;
    private String banExpireDate;
    
    // Team report info
    private Boolean isTeamReport;
    private Integer teamReportCount;
    private String teamReportGroupId;
    private java.util.List<String> teamMemberNames; // List of all team member names for team reports
}
