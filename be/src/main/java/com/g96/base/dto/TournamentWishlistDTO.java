package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentWishlistDTO {
    private Long id;
    private Long userId;
    private Long tournamentId;
    private String tournamentTitle;
    private String tournamentBannerUrl;
    private LocalDate startDate;
    private LocalDate endDate;
    private String status;
    private String organizationUnit;
    private Integer numberOfTeam;
    private String competitionLocation;
    private Long registrationFee;
    private Integer registeredTeamsCount;
    private Long totalPrize;
}
