package com.g96.base.dto.websocket;

import java.time.OffsetDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BracketLockedEventDTO {
    private String type = "BRACKET_LOCKED";
    private Long tournamentId;
    private Long bracketId;
    private UserInfo lockedBy;
    private OffsetDateTime lockedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserInfo {
        private Long userId;
        private String userName;
    }
}

