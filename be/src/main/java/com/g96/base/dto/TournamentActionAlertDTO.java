package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentActionAlertDTO {
    private Long tournamentId;
    private String tournamentTitle;
    private List<String> alerts;
    private boolean hasBracket;
    private boolean hasMatches;
    private int pendingTeamsCount;
    private int totalTeamsCount;
}
