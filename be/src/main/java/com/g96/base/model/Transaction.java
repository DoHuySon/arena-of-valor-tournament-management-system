package com.g96.base.model;

import java.time.LocalDateTime;

import com.g96.base.enums.VNPayResponseCode;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Data
@AllArgsConstructor
@NoArgsConstructor
public class Transaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "registration_id", nullable = false)
    private TournamentRegistration tournamentRegistration;

    @Column(nullable = false)
    private long amount;

    private String vnpTxnRef;

    private String vnpTransactionNo;

    private Long orderCode;

    @Enumerated(EnumType.STRING)
    private VNPayResponseCode vnpResponseCode;
    private LocalDateTime createdAt;

    private LocalDateTime payDate;

    private LocalDateTime expiredAt;

    @Enumerated(EnumType.STRING)
    private TransactionStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TransactionType transactionType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "original_transaction_id")
    private Transaction originalTransaction;

    @Column(nullable = false, columnDefinition = "int default 0")
    private int retryCount = 0;

    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private User createdBy;

    public enum TransactionStatus {
        PENDING,
        SUCCESS,
        FAILED,
        CANCELLED,
        EXPIRED,
    }

    public enum TransactionType {
        PAYMENT,
        REFUND
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
