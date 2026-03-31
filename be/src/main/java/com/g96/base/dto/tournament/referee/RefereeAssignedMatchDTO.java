package com.g96.base.dto.tournament.referee;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RefereeAssignedMatchDTO {
    private Long id;
    private Integer matchOrder;
    private String roundName;
    private Integer roundNumber;
    private String tournamentTitle;
    private TeamInfo teamA;
    private TeamInfo teamB;
    private TeamInfo winner;
    private boolean hasWinner; // true nếu trận đã có đội thắng
    
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TeamInfo {
        private Long id;
        private String name;
        private String logoUrl;
    }
}
