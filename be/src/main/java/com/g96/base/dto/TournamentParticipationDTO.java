// TournamentParticipationDTO.java
package com.g96.base.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

import com.g96.base.model.TournamentRegistration.RegistrationStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TournamentParticipationDTO {

    private Long registrationId;
    private Long tournamentId;
    private String tournamentTitle;
    private String tournamentBanner;
    private LocalDate tournamentStartDate;
    private LocalDate tournamentEndDate;
    private String tournamentStatus;
    private String teamName;
    private String teamLogoUrl;
    private Long teamId;
    private LocalDateTime registrationDate;
    private RegistrationStatus registrationStatus;
    private Long registrationFee;
    private Boolean isRefunded;
    private String adminNotes;
    private Integer rosterCount;
    private String achievement; // Ranking for finished tournaments (e.g., "Vô địch", "Top 4")
    private TournamentRegistrationDTO.TransactionInfoDTO paymentTransaction;
    private TournamentRegistrationDTO.TransactionInfoDTO refundTransaction;
}
