package com.g96.base.dto.match;

import com.g96.base.enums.MatchFinishType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchDetailDTO {
    private Long id;
    private String state;
    private Integer roundNumber;
    private String roundName;
    private MatchTeamDetailDTO teamA;
    private MatchTeamDetailDTO teamB;
    private Long winnerId;
    private MatchScheduleInfoDTO schedule;
    private MatchRefereeInfoDTO referee;
    private MatchFinishType finishType;
    private PermissionsDTO permissions;
    private Integer unreadReportCount;
    private Boolean teamACheckedIn;
    private Boolean teamBCheckedIn;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PermissionsDTO {
        private boolean canEditSchedule; // Required
        private boolean canEditResult; // Optional (trả về true/false)
        private boolean canEditScoreOnly; // Optional (trả về true/false)
        private boolean canCheckIn; // Có thể check-in
        private boolean canStartMatch; // Có thể bắt đầu trận
        private boolean canUpdateScore; // Có thể cập nhật điểm live
        private boolean canFinishMatch; // Có thể kết thúc trận
    }
}
