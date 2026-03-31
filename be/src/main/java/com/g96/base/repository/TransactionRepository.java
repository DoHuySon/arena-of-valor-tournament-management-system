package com.g96.base.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import com.g96.base.dto.TransactionMonthlyRevenueDTO;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.Transaction;
import com.g96.base.model.Transaction.TransactionStatus;
import com.g96.base.model.Transaction.TransactionType;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long>, JpaSpecificationExecutor<Transaction> {
        List<Transaction> findByStatusAndExpiredAtBefore(TransactionStatus status, LocalDateTime cutoff);

        List<Transaction> findByTournamentRegistrationIdAndTransactionTypeAndStatus(
                        Long registrationId, TransactionType transactionType, TransactionStatus status);

        Optional<Transaction> findByTournamentRegistrationAndTransactionTypeAndStatus(
                        TournamentRegistration registration, Transaction.TransactionType type,
                        Transaction.TransactionStatus status);

        @Query("SELECT t FROM Transaction t WHERE t.transactionType = 'REFUND' AND t.status = 'FAILED' AND t.createdAt >= :since AND t.retryCount < :maxRetry")
        List<Transaction> findFailedRefundsForRetry(@Param("since") LocalDateTime since,
                        @Param("maxRetry") int maxRetry);

        boolean existsByOriginalTransactionAndStatusIn(
                        Transaction originalTransaction, List<Transaction.TransactionStatus> statuses);

        Optional<Transaction> findByVnpTxnRefAndStatus(String vnpTxnRef, Transaction.TransactionStatus status);

        // Đếm số lượng đội đã thanh toán thành công cho một tournament
        @Query("SELECT COUNT(DISTINCT t.tournamentRegistration.id) FROM Transaction t " +
                        "WHERE t.tournamentRegistration.tournament.id = :tournamentId " +
                        "AND t.transactionType = 'PAYMENT' " +
                        "AND t.status = 'SUCCESS'")
        long countSuccessfulPaymentsByTournamentId(@Param("tournamentId") Long tournamentId);

        Transaction findByVnpTxnRef(String vnpTxnRef);

        Transaction findByOrderCode(long orderCode);

        // Lấy tất cả giao dịch của user (những giao dịch user tạo)
        @Query("select t from Transaction t "
                        + "join fetch t.tournamentRegistration tr "
                        + "join fetch tr.team tm "
                        + "join fetch tr.tournament tou "
                        + "where t.createdBy.id = :userId "
                        + "order by t.createdAt desc")
        List<Transaction> findAllByCreatorUserId(@Param("userId") Long userId);

        // Tìm TẤT CẢ transactions theo registration ID và status (có thể có nhiều
        // PENDING)
        List<Transaction> findAllByTournamentRegistrationIdAndStatus(
                        Long registrationId, TransactionStatus status);

        @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t " +
                        "WHERE t.transactionType = :type " +
                        "AND t.status = :status")
        long sumAmountByTypeAndStatus(TransactionType type, TransactionStatus status);

        List<Transaction> findAllByStatusIn(List<TransactionStatus> statuses);

        List<Transaction> findByTournamentRegistrationIdAndStatus(Long registrationId, TransactionStatus status);

        // Tính tổng tiền đăng ký thành công của một giải đấu
        @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t " +
                        "WHERE t.tournamentRegistration.tournament.id = :tournamentId " +
                        "AND t.status = 'SUCCESS'")
        long sumSuccessfulPaymentsByTournamentId(@Param("tournamentId") Long tournamentId);

    @Query("SELECT new com.g96.base.dto.TransactionMonthlyRevenueDTO(" +
            "MONTH(t.createdAt), YEAR(t.createdAt), SUM(t.amount)) " +
            "FROM Transaction t " +
            "WHERE t.transactionType = :type " +
            "AND t.status = :status " +
            "AND t.createdAt >= :startDate " +
            "GROUP BY YEAR(t.createdAt), MONTH(t.createdAt) " +
            "ORDER BY YEAR(t.createdAt), MONTH(t.createdAt)")
    List<TransactionMonthlyRevenueDTO> getMonthlyRevenue(
            @Param("type") Transaction.TransactionType type,
            @Param("status") Transaction.TransactionStatus status,
            @Param("startDate") LocalDateTime startDate
    );
}
