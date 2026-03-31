package com.g96.base.dto;

import java.time.LocalDateTime;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TeamTournamentHistoryDTO {
    private Long tournamentId;
    private String tournamentName;
    private String tournamentBanner;
    private String achievement; // Rank or result (e.g., "Vô địch", "Top 4")
    private LocalDateTime date;
    private Integer totalMatches;
    private Integer wins;
    private Integer losses;
    private List<MatchHistoryDTO> matches;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MatchHistoryDTO {
        private Long matchId;
        private String opponentName;
        private String opponentLogo;
        private String result; // "WIN", "LOSS"
        private Integer scoreTeam;
        private Integer scoreOpponent;
        private String roundName;
        private LocalDateTime matchTime;
    }
}
