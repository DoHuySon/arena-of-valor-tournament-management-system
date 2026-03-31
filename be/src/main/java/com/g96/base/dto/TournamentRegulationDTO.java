package com.g96.base.dto;

import lombok.Data;

@Data
public class TournamentRegulationDTO {
    private Long id;
    private Long tournamentId;
    private String ruleTitle;
    private String ruleContent;
}
