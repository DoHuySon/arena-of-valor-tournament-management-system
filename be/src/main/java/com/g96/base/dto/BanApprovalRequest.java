package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BanApprovalRequest {
    private Long banId;
    private Boolean approved; // true = approve, false = reject
    private String rejectReason; // Optional, for when rejected
    private Integer banDurationMonths; // Optional, số tháng cấm (1, 3, 6, 9, 12)
    private Integer customBanDays; // Optional, số ngày cấm tùy chỉnh
}
