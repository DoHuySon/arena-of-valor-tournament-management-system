package com.g96.base.dto;

import java.time.LocalDateTime;

import lombok.*;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Data
public class BugReportDTO {
    private Long id;
    private String title;
    private String content;
    private String imageUrl;
    private LocalDateTime createdAt;
    private Long createdBy;
    private Boolean isResponded;
    private String responseContent;
    private LocalDateTime respondedAt;
}
