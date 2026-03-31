package com.g96.base.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ManualBanRequest {
    private String userEmail;
    private String reason;
    private Integer banDurationDays; // null = permanent
}
