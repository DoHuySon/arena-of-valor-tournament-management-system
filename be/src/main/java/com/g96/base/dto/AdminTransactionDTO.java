package com.g96.base.dto;

import java.time.LocalDateTime;

import com.g96.base.model.Transaction.TransactionStatus;
import com.g96.base.model.Transaction.TransactionType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminTransactionDTO {
    private Long id;
    private Long orderCode;
    private Long amount;
    private TransactionStatus status;
    private TransactionType transactionType;
    private String tournamentName;
    private String teamName;
    private String creatorUserName; // Tên người tạo giao dịch (team.createdBy)
    private Long creatorUserId; // ID người tạo
    private LocalDateTime transactionDate; // Ưu tiên payDate, fallback createdAt
    private String description;
}
