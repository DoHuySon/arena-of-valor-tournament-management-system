package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TeamMemberEligibilityDTO {
    private Long teamId;
    private String teamName;
    private List<MemberStatus> members;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MemberStatus {
        private Long userId;
        private String userName;
        private String userAvatar;
        private String role; // LEADER, OFFICIAL, RESERVE
        private Boolean isEligible;
        private String ineligibleReason;
    }
}
