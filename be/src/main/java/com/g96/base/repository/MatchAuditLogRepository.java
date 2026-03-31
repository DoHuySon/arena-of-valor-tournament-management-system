package com.g96.base.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.g96.base.enums.AuditAction;
import com.g96.base.model.MatchAuditLog;

@Repository
public interface MatchAuditLogRepository extends JpaRepository<MatchAuditLog, Long> {
    
    List<MatchAuditLog> findByMatchIdOrderByTimestampDesc(Long matchId);
    
    Page<MatchAuditLog> findByMatchIdOrderByTimestampDesc(Long matchId, Pageable pageable);
    
    List<MatchAuditLog> findByUserIdOrderByTimestampDesc(Long userId);
    
    Page<MatchAuditLog> findByUserIdOrderByTimestampDesc(Long userId, Pageable pageable);
    
    List<MatchAuditLog> findByMatchIdAndActionOrderByTimestampDesc(Long matchId, AuditAction action);
    
    List<MatchAuditLog> findByMatchIdAndUserIdOrderByTimestampDesc(Long matchId, Long userId);
    
    @Query("SELECT mal FROM MatchAuditLog mal " +
           "WHERE mal.match.id = :matchId " +
           "AND (:action IS NULL OR mal.action = :action) " +
           "AND (:userId IS NULL OR mal.user.id = :userId) " +
           "AND (:startDate IS NULL OR mal.timestamp >= :startDate) " +
           "AND (:endDate IS NULL OR mal.timestamp <= :endDate) " +
           "ORDER BY mal.timestamp DESC")
    List<MatchAuditLog> findByMatchIdWithFilters(
        @Param("matchId") Long matchId,
        @Param("action") AuditAction action,
        @Param("userId") Long userId,
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );
    
    @Query("SELECT mal FROM MatchAuditLog mal " +
           "WHERE mal.match.id = :matchId " +
           "AND (:action IS NULL OR mal.action = :action) " +
           "AND (:userId IS NULL OR mal.user.id = :userId) " +
           "AND (:startDate IS NULL OR mal.timestamp >= :startDate) " +
           "AND (:endDate IS NULL OR mal.timestamp <= :endDate) " +
           "ORDER BY mal.timestamp DESC")
    Page<MatchAuditLog> findByMatchIdWithFilters(
        @Param("matchId") Long matchId,
        @Param("action") AuditAction action,
        @Param("userId") Long userId,
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate,
        Pageable pageable
    );
    
    @Query("SELECT mal FROM MatchAuditLog mal " +
           "WHERE mal.match.bracketRound.bracket.tournament.id = :tournamentId " +
           "AND (:action IS NULL OR mal.action = :action) " +
           "AND (:userId IS NULL OR mal.user.id = :userId) " +
           "AND (:startDate IS NULL OR mal.timestamp >= :startDate) " +
           "AND (:endDate IS NULL OR mal.timestamp <= :endDate) " +
           "ORDER BY mal.timestamp DESC")
    List<MatchAuditLog> findByTournamentIdWithFilters(
        @Param("tournamentId") Long tournamentId,
        @Param("action") AuditAction action,
        @Param("userId") Long userId,
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );
}

