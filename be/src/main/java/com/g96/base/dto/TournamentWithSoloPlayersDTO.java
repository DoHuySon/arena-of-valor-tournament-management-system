package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentWithSoloPlayersDTO {
    private Long id;
    private String title;
    private String bannerUrl;
    private Long soloPlayerCount;
    private LocalDateTime registrationCloseDate;
    private String competitionLocation;
}
