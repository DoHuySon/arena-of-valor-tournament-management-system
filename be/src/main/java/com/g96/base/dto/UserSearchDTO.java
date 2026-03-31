package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserSearchDTO {
    private Long id;
    private String name;
    private String email;
    private String avatarUrl;
    private String rank; // Rank trong game (nếu có)

    // Game statistics (optional)
    private GameStatsDTO gameStats;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GameStatsDTO {
        private Integer matchesPlayed;
        private Double winRate;
    }
}
