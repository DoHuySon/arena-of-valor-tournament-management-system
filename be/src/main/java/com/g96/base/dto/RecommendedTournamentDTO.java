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
public class RecommendedTournamentDTO {
    private Long id;
    private String title;
    private String bannerUrl;
    private String status;
    private String startDate;
    private String endDate;
    private String competitionLocation;
    private Long registrationFee;
    private Integer numberOfTeam;
    private Integer registeredTeams;
    private List<String> matchReasons; // Lý do gợi ý: ["matches_gender", "nearby_location", "suitable_age"]
}
