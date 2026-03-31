package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.enums.VNPayResponseCode;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.Transaction;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TransactionRepository;
import com.g96.base.service.Impl.TournamentRegistrationService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class RefundService {
    private final VNPayService vnPayService;
    private final TransactionRepository transactionRepository;
    private final TournamentRegistrationRepository registrationRepository;
    private final TournamentRegistrationService tournamentRegistrationService; // Thêm service này

    @Transactional
    public void processRefund(Long registrationId, long refundAmount, String reason) {
        log.info("Processing cancellation for registration: {}", registrationId);

        TournamentRegistration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new RuntimeException("Registration not found"));

        if (refundAmount > 0) {
            log.info("Paid registration cancellation. Amount to refund: {}", refundAmount);
            processPaidRefund(registration, refundAmount, reason);
        } else {
            log.info("Free registration cancellation for ID {}. No refund needed.", registrationId);
            tournamentRegistrationService.updateRegistrationAfterRefund(registration, reason);
        }
    }

    private void processPaidRefund(TournamentRegistration registration, long refundAmount, String reason) {
        Transaction paymentTransaction = transactionRepository
                .findByTournamentRegistrationAndTransactionTypeAndStatus(
                        registration,
                        Transaction.TransactionType.PAYMENT,
                        Transaction.TransactionStatus.SUCCESS)
                .orElseThrow(() -> new RuntimeException("No successful payment found"));

        boolean refundInitiated = transactionRepository.existsByOriginalTransactionAndStatusIn(
                paymentTransaction,
                List.of(Transaction.TransactionStatus.PENDING, Transaction.TransactionStatus.SUCCESS));

        if (refundInitiated) {
            log.warn("Registration {} already has a pending or successful refund. Skipping.", registration.getId());
            return;
        }

        Transaction refundTransaction = createRefundTransaction(
                registration, paymentTransaction, refundAmount, reason);

        log.warn("!!! MOCKING VNPay REFUND CALL: ASSUMING SUCCESS FOR TESTING !!!");
        refundTransaction.setStatus(Transaction.TransactionStatus.SUCCESS);
        refundTransaction.setPayDate(LocalDateTime.now());
        transactionRepository.save(refundTransaction);
        tournamentRegistrationService.updateRegistrationAfterRefund(registration, "Mocked successful refund.");
        log.info("Mock refund successful for registration: {}", registration.getId());

        try {
            String transactionNo = extractTransactionNo(paymentTransaction);
            String transactionDate = formatTransactionDate(paymentTransaction);

            vnPayService.processRefund(
                    paymentTransaction.getVnpTxnRef(),
                    refundAmount,
                    transactionNo,
                    transactionDate,
                    reason,
                    "YOUR_PUBLIC_IP");

            log.info("Refund request sent successfully. Waiting for IPN confirmation.", registration.getId());

        } catch (Exception e) {
            log.error("Failed to SEND refund request for registration {}: {}", registration.getId(), e.getMessage());
            refundTransaction.setStatus(Transaction.TransactionStatus.FAILED);
            transactionRepository.save(refundTransaction);
            throw new RuntimeException("Sending refund request failed: " + e.getMessage(), e);
        }
    }

    /**
     * Thử lại một giao dịch refund đã thất bại.
     */
    @Transactional
    public void retryRefund(Transaction failedRefundTransaction) {
        log.info("Retrying refund for transaction ID: {}", failedRefundTransaction.getId());

        failedRefundTransaction.setRetryCount(failedRefundTransaction.getRetryCount() + 1);
        failedRefundTransaction.setStatus(Transaction.TransactionStatus.PENDING);
        transactionRepository.save(failedRefundTransaction);

        Transaction paymentTransaction = failedRefundTransaction.getOriginalTransaction();
        if (paymentTransaction == null) {
            throw new RuntimeException("Original payment transaction not found for retry.");
        }

        try {
            String transactionNo = extractTransactionNo(paymentTransaction);
            String transactionDate = formatTransactionDate(paymentTransaction);

            vnPayService.processRefund(
                    paymentTransaction.getVnpTxnRef(),
                    failedRefundTransaction.getAmount(),
                    transactionNo,
                    transactionDate,
                    "Retry refund for txn " + failedRefundTransaction.getId(),
                    "127.0.0.1");

            log.info("Retry request sent successfully for transaction: {}", failedRefundTransaction.getId());
        } catch (Exception e) {
            log.error("Retry failed again for transaction {}: {}", failedRefundTransaction.getId(), e.getMessage());
            failedRefundTransaction.setStatus(Transaction.TransactionStatus.FAILED);
            transactionRepository.save(failedRefundTransaction);
        }
    }

    private Transaction createRefundTransaction(
            TournamentRegistration registration,
            Transaction paymentTransaction,
            long amount,
            String reason) {

        Transaction refundTxn = new Transaction();
        refundTxn.setTournamentRegistration(registration);
        refundTxn.setTransactionType(Transaction.TransactionType.REFUND);
        refundTxn.setAmount(amount);
        // Gợi ý: Dùng vnpTxnRef của payment gốc để dễ truy vết hơn
        refundTxn.setVnpTxnRef("RF_" + paymentTransaction.getVnpTxnRef());
        refundTxn.setStatus(Transaction.TransactionStatus.PENDING);
        refundTxn.setOriginalTransaction(paymentTransaction);
        // vnpExpireDate không thực sự cần thiết cho refund
        // refundTxn.setVnpExpireDate(LocalDateTime.now().plusHours(24));

        return transactionRepository.save(refundTxn);
    }

    private String extractTransactionNo(Transaction paymentTransaction) {
        String transactionNo = paymentTransaction.getVnpTransactionNo();
        if (transactionNo == null || transactionNo.isEmpty()) {
            throw new RuntimeException(
                    "VNPay Transaction Number not found for transaction: " +
                            paymentTransaction.getId());
        }
        return transactionNo;
    }

    private String formatTransactionDate(Transaction paymentTransaction) {
        LocalDateTime payDate = paymentTransaction.getPayDate();
        if (payDate == null) {
            throw new RuntimeException("Payment date not found for transaction: " + paymentTransaction.getId());
        }
        return payDate.format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"));
    }
}
