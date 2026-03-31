package com.g96.base.dto;

import java.time.LocalDateTime;

import com.g96.base.model.TournamentRegistration.RefundStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminRefundDTO {
    private Long id; // Registration ID
    private Long tournamentId;
    private String tournamentName;
    private String teamName;

    // Payer info (from Transaction.createdBy)
    private Long payerId;
    private String payerName;
    private String payerEmail;

    // Bank info (from payer User)
    private String bankName;
    private String bankAccountNumber;
    private String bankAccountOwnerName;

    private Long amount;
    private RefundStatus status;
    private String proofUrl;
    private LocalDateTime refundDate;
    private LocalDateTime registrationDate;
}
