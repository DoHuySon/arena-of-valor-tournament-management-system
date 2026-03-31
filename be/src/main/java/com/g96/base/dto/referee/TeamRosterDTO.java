package com.g96.base.dto.referee;

import com.g96.base.enums.Position;
import com.g96.base.enums.TeamMemberRole;
import com.g96.base.model.Ban.BanStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeamRosterDTO {
    private Long rosterId;
    private Long userId;
    private String realName;
    private String inGameName;
    private String gameId;
    private Position position;
    private TeamMemberRole role;
    private String userAvatar;
    private Boolean isBanned;
    private BanStatus banStatus; // ACTIVE, EXPIRED, REVOKED
    private String banReason;
    private String banStartDate;
    private String banEndDate;
    private String banDuration;
    private String identityCardFrontImage;
    private String identityCardBackImage;
    private String studentCardImage;
}
