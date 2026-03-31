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
public class BracketMetadataUpdatedEventDTO {
    private String type = "BRACKET_METADATA_UPDATED";
    private Long tournamentId;
    private Long bracketId;
    private BracketMetadata metadata;
    private OffsetDateTime updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BracketMetadata {
        private String phase;
        private Long currentVersionId;
        private Long currentScheduleVersionId;
        private Boolean isBracketPublished;
        private Boolean isSchedulePublished;
        private OffsetDateTime bracketAutoPublishAt;
        private OffsetDateTime scheduleAutoPublishAt;
    }
}

