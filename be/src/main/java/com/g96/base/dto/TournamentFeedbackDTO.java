package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentFeedbackDTO {
    private Long id;
    private Long userId;
    private Long tournamentId;
    private Long registrationId;
    private String teamName;
    private String playerName;
    private Integer overallRating;
    private Integer organizationRating;
    private Integer systemRating;
    private Integer prizeRating;
    private Integer experienceRating;
    private String comments;
    private String submittedAt;
    private Boolean isViewed;
}
