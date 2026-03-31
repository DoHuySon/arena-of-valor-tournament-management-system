package com.g96.base.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewReportRequest {
    private String comment;
    private String escalationReason; // Only for escalate action
    private Integer banDurationDays; // Only for approve action, null = permanent ban
}
