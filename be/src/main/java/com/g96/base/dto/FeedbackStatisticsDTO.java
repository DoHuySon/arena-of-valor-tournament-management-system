package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FeedbackStatisticsDTO {
    private Long tournamentId;
    private String tournamentTitle;
    private Long totalFeedbacks;
    private Long totalParticipants;
    private Double averageOverallRating;
    private Double averageOrganizationRating;
    private Double averageSystemRating;
    private Double averagePrizeRating;
    private Double averageExperienceRating;
}
