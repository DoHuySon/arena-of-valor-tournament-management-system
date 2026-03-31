package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TeamStatisticsDTO {
    /**
     * Tỉ lệ thắng của đội (0.0 - 100.0)
     * Tính bằng: (Số trận thắng / Tổng số trận đã đấu) * 100
     */
    private Double winRate;

    /**
     * Tổng số trận thắng
     */
    private Integer totalWins;

    /**
     * Tổng số trận đã đấu (FINISHED)
     */
    private Integer totalMatches;

    /**
     * Hạng cao nhất đạt được trong các giải đấu
     * VD: "Vô địch", "Á quân", "Top 4", "Top 8"
     */
    private String highestRank;

    /**
     * Giải đấu mà đội đạt được hạng cao nhất
     */
    private String highestRankTournament;

    /**
     * Tổng số giải đấu đã tham gia
     */
    private Integer totalTournaments;
}
