package com.g96.base.dto;

import lombok.Data;

@Data
public class TournamentPrizeDTO {
    private Long id;
    private Long tournamentId;
    private Integer rank;
    private String prizeName;
    private Long amount;
    private String description;
}
