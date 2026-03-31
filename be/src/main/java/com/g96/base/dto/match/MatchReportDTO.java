package com.g96.base.dto.match;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchReportDTO {
    private Long id;
    private String reason;
    private String evidenceUrl; // URL ảnh bằng chứng
    private Long registrationId; // ID của đội vi phạm (TournamentRegistration)
    private LocalDateTime createdDate;
    private Boolean isRead;
}

