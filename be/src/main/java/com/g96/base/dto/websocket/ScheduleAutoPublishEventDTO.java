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
public class ScheduleAutoPublishEventDTO {
    private String type = "SCHEDULE_AUTO_PUBLISH";
    private Long tournamentId;
    private Long bracketId;
    private Long scheduleVersionId;
    private String status; // "SUCCESS" | "FAILED" | "PENDING"
    private String message;
    private OffsetDateTime publishedAt;
}

