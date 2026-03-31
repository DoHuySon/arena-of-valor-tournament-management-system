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
public class SchedulePublishedEventDTO {
    private String type = "SCHEDULE_PUBLISHED";
    private Long tournamentId;
    private Long bracketId;
    private Long scheduleVersionId;
    private UserInfo publishedBy;
    private OffsetDateTime publishedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserInfo {
        private Long userId;
        private String userName;
    }
}

