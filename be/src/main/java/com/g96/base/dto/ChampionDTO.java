package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChampionDTO {
    private Long registrationId;
    private String teamName;
    private String logoUrl;
    private Long matchId;
    private Integer scoreA;
    private Integer scoreB;
    private String scheduledTime;
    private String format;
}
