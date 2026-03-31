package com.g96.base.repository;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.g96.base.model.Ban;
import com.g96.base.model.Ban.BanStatus;
import com.g96.base.model.User;

import java.util.List;

public interface BanRepository extends JpaRepository<Ban, Long> {

    boolean existsByUserIdAndStatusEquals(Long userId, BanStatus status);
    List<Ban> findBanByUserId(Long userId);
    List<Ban> findByStatus(BanStatus status);
    List<Ban> findByUserAndStatus(User user, BanStatus status);
    
    /**
     * Find bans by user and status with report eager loaded to avoid lazy loading issues
     */
    @Query("SELECT b FROM Ban b LEFT JOIN FETCH b.report WHERE b.user = :user AND b.status = :status")
    List<Ban> findByUserAndStatusWithReport(@Param("user") User user, @Param("status") BanStatus status);

     /**
     * ✅ FIXED: Kiểm tra user có bị ban APPROVED tại thời điểm hiện tại không
     *
     * Ban APPROVED = status APPROVED và (expireDate IS NULL hoặc expireDate > now)
     * - expireDate IS NULL = permanent ban (vĩnh viễn)
     * - expireDate > now = temporary ban còn hiệu lực
     */
    @Query("SELECT b FROM Ban b WHERE b.user = :user " +
           "AND b.status = 'APPROVED' " +
           "AND (b.expireDate IS NULL OR b.expireDate > :now)")
    Optional<Ban> findActiveBanByUser(@Param("user") User user, @Param("now") LocalDateTime now);

    /**
     * Kiểm tra user có bị ban không (trả về boolean)
     */
    default boolean isUserBanned(User user) {
        return findActiveBanByUser(user, LocalDateTime.now()).isPresent();
    }
    
    @Query("SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END FROM Ban b WHERE b.user.id = :userId AND b.status = 'APPROVED' AND (b.expireDate IS NULL OR b.expireDate > CURRENT_TIMESTAMP)")
    boolean hasActiveBan(@Param("userId") Long userId);

    /**
     * Get all active bans for tournaments owned by a specific tournament leader
     * Includes both tournament-specific bans and manual bans (tournament = null)
     */
    @Query("SELECT b FROM Ban b WHERE b.createdBy.id = :tournamentLeaderId " +
           "AND b.scope = 'TOURNAMENT_LEADER' " +
           "AND b.status = 'ACTIVE' " +
           "ORDER BY b.createdDate DESC")
    List<Ban> findBansByTournamentLeader(@Param("tournamentLeaderId") Long tournamentLeaderId);

    /**
     * Check if user is already banned by specific tournament leader with specific scope
     */
    boolean existsByUserIdAndCreatedByIdAndScopeAndStatus(
            Long userId, 
            Long createdById, 
            Ban.BanScope scope,
            Ban.BanStatus status
    );

    /**
     * Find all expired bans that need to be updated
     * Status = ACTIVE and expireDate is not null and expireDate < now
     */
    @Query("SELECT b FROM Ban b WHERE b.status = 'ACTIVE' " +
           "AND b.expireDate IS NOT NULL " +
           "AND b.expireDate < :now")
    List<Ban> findExpiredBans(@Param("now") LocalDateTime now);

    /**
     * Count distinct users by ban status
     */
    @Query("SELECT COUNT(DISTINCT b.user) FROM Ban b WHERE b.status = :status")
    long countDistinctUsersByStatus(@Param("status") BanStatus status);
}
