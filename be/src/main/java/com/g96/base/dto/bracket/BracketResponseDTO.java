package com.g96.base.dto.bracket;

import java.time.OffsetDateTime;

import com.g96.base.enums.AutoPublishStatus;
import com.g96.base.enums.BracketStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BracketResponseDTO {
    private Long bracketId;
    private BracketStatus phase;
    private Long currentVersionId;
    private Long currentScheduleVersionId;
    private Boolean isBracketPublished;
    private Boolean isSchedulePublished;
    private Boolean isLockedBracketVersion;

    private OffsetDateTime bracketAutoPublishAt;
    private OffsetDateTime scheduleAutoPublishAt;
    private AutoPublishStatus bracketAutoPublishStatus;
    private AutoPublishStatus scheduleAutoPublishStatus;
    private OffsetDateTime lastBracketAutoPublishAttemptAt;
    private OffsetDateTime lastScheduleAutoPublishAttemptAt;
    private String bracketAutoPublishMessage;
    private String scheduleAutoPublishMessage;
}
