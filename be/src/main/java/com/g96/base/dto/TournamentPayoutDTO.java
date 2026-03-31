package com.g96.base.dto;

import java.time.LocalDateTime;

import com.g96.base.model.TournamentPayout.PayoutStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentPayoutDTO {
    private Long id;
    private Long tournamentId;
    private String tournamentName;
    private String seasonName;
    private String organizerName;
    private Long totalAmount; // Tiền cần chuyển cho BTC
    private Long overpaidAmount; // Tiền thừa do user chuyển nhiều lần
    private Integer teamCount;
    private Long registrationFee;
    private PayoutStatus status;
    private String proofImageUrl;
    private String note;
    private LocalDateTime tournamentEndDate;
    private LocalDateTime updatedAt;
}
