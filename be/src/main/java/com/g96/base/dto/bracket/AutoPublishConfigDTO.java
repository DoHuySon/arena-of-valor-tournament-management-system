package com.g96.base.dto.bracket;

import java.time.OffsetDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AutoPublishConfigDTO {
    private OffsetDateTime bracketAutoPublishAt;
    private OffsetDateTime scheduleAutoPublishAt;
    private Boolean clearBracketAutoPublish;
    private Boolean clearScheduleAutoPublish;
}

