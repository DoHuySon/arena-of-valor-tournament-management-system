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
public class BracketAutoPublishEventDTO {
    private String type = "BRACKET_AUTO_PUBLISH";
    private Long tournamentId;
    private Long bracketId;
    private String status; // "SUCCESS" | "FAILED" | "PENDING"
    private String message;
    private OffsetDateTime publishedAt;
}

