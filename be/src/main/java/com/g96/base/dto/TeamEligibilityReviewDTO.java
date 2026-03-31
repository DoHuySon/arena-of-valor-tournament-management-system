package com.g96.base.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeamEligibilityReviewDTO {
    
    private Long teamId;
    private String teamName;
    private List<MemberEligibilityDTO> eligibleMembers;
    private List<MemberEligibilityDTO> ineligibleMembers;
    private boolean canProceed; // Có thể tiếp tục hay không (>= 5 người hợp lệ)
    private String warningMessage;
    private Long registrationFee;


    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MemberEligibilityDTO {
        private Long userId;
        private String name;
        private String avatar;
        private String role; // LEADER, OFFICIAL, RESERVE
        private boolean isEligible;
        private String ineligibleReason;
    }
}