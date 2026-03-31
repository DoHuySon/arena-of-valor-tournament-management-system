package com.g96.base.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegistration.RegistrationStatus;
import com.g96.base.model.Transaction;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentRegistrationDTO {
    private Long id;
    private Long tournamentId;
    private String tournamentTitle;
    private String teamName;
    private String teamLogoUrl;
    private Long teamId;
    private LocalDateTime registrationDate;
    private RegistrationStatus status;
    private String adminNotes;
    private Long registrationFee;
    private Boolean isRefunded;
    private List<TournamentRosterDTO> roster;
    private Integer rosterCount;

    // Transaction information
    private TransactionInfoDTO paymentTransaction;
    private TransactionInfoDTO refundTransaction;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TransactionInfoDTO {
        private Long id;
        private Long amount;
        private String transactionNo;
        private LocalDateTime payDate;
        private String status;
        private String transactionType;
        private LocalDateTime createdAt;
        private LocalDateTime expireDate;

        public static TransactionInfoDTO fromEntity(Transaction transaction) {
            if (transaction == null) {
                return null;
            }
            return TransactionInfoDTO.builder()
                    .id(transaction.getId())
                    .amount(transaction.getAmount())
                    .transactionNo(transaction.getVnpTransactionNo())
                    .payDate(transaction.getPayDate())
                    .status(transaction.getStatus() != null ? transaction.getStatus().toString() : null)
                    .transactionType(
                            transaction.getTransactionType() != null ? transaction.getTransactionType().toString()
                                    : null)
                    .createdAt(transaction.getCreatedAt())
                    .expireDate(transaction.getExpiredAt())
                    .build();
        }
    }

    public static TournamentRegistrationDTO fromEntity(TournamentRegistration registration) {
        if (registration == null) {
            return null;
        }

        // Find payment and refund transactions
        Transaction paymentTx = null;
        Transaction refundTx = null;

        if (registration.getTransactions() != null && !registration.getTransactions().isEmpty()) {
            for (Transaction tx : registration.getTransactions()) {
                if (tx.getTransactionType() == Transaction.TransactionType.PAYMENT && paymentTx == null) {
                    paymentTx = tx;
                } else if (tx.getTransactionType() == Transaction.TransactionType.REFUND && refundTx == null) {
                    refundTx = tx;
                }
            }
        }

        return TournamentRegistrationDTO.builder()
                .id(registration.getId())
                .tournamentId(registration.getTournament() != null ? registration.getTournament().getId() : null)
                .tournamentTitle(registration.getTournament() != null ? registration.getTournament().getTitle() : null)
                .teamName(registration.getTeamName())
                .teamLogoUrl(registration.getTeamLogoUrl())
                .teamId(registration.getTeam() != null ? registration.getTeam().getId() : null)
                .registrationDate(registration.getRegistrationDate())
                .status(registration.getStatus())
                .adminNotes(registration.getAdminNotes())
                .registrationFee(registration.getRegistrationFee())
                .roster(registration.getRoster() != null
                        ? registration.getRoster().stream()
                                .map(TournamentRosterDTO::fromEntity)
                                .collect(Collectors.toList())
                        : null)
                .rosterCount(registration.getRoster() != null ? registration.getRoster().size() : 0)
                .paymentTransaction(TransactionInfoDTO.fromEntity(paymentTx))
                .refundTransaction(TransactionInfoDTO.fromEntity(refundTx))
                .build();
    }
}
