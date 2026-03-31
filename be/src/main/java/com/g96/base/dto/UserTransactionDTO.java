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
public class UserTransactionDTO {
    private Long id;
    private Long orderCode; // Mã giao dịch (theo yêu cầu)
    private Long amount;
    private TransactionStatus status;
    private TransactionType transactionType;
    private String tournamentName;
    private String teamName;
    private LocalDateTime transactionDate; // ưu tiên payDate, fallback createdAt
    private String description; // Mô tả lỗi hoặc thông tin giao dịch
}
