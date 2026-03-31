package com.g96.base.dto.publicbracket;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublicScheduleDTO {
    private Long matchId;
    private String date;  // ISO 8601 format: "2025-11-25"
    private String time;  // Format: "HH:mm" or "HH:mm:ss"
    private String location;
}

