package com.g96.base.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateReportRequest {
    private Long userId;
    private Long tournamentRegistrationId;
    private Long matchId;
    private String type; // CHECK_IN or IN_MATCH
    private String reason;
    // evidenceFile will be handled as MultipartFile in controller
}
