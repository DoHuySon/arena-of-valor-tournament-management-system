package com.g96.base.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.g96.base.model.Report;
import com.g96.base.model.Report.ReportStatus;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {

    // Tournament Leader queries
    @Query("SELECT r FROM Report r " +
           "WHERE r.tournamentRegistration.tournament.createdBy.id = :tournamentLeaderId " +
           "AND r.status = 'PENDING' " +
           "ORDER BY r.createdDate DESC")
    Page<Report> findPendingReportsByTournamentLeader(@Param("tournamentLeaderId") Long tournamentLeaderId, Pageable pageable);

    @Query("SELECT r FROM Report r " +
           "WHERE r.tournamentRegistration.tournament.createdBy.id = :tournamentLeaderId " +
           "AND r.tournamentLeaderReviewed = true " +
           "ORDER BY r.tournamentLeaderReviewedDate DESC")
    Page<Report> findReviewedReportsByTournamentLeader(@Param("tournamentLeaderId") Long tournamentLeaderId, Pageable pageable);

    // Statistics
    @Query("SELECT COUNT(r) FROM Report r " +
           "WHERE r.tournamentRegistration.tournament.createdBy.id = :tournamentLeaderId " +
           "AND r.status = 'PENDING'")
    long countPendingByTournamentLeader(@Param("tournamentLeaderId") Long tournamentLeaderId);

    List<Report> findByUserIdAndStatus(Long userId, ReportStatus status);
    
    List<Report> findByUserId(Long userId);

    // Find reports for a match (IN_MATCH type, PENDING status)
    @Query("SELECT r FROM Report r " +
           "WHERE r.match.id = :matchId " +
           "AND r.type = 'IN_MATCH' " +
           "AND r.status = 'PENDING' " +
           "ORDER BY r.createdDate DESC")
    List<Report> findLatestPendingInMatchReportByMatchId(@Param("matchId") Long matchId);

    // Find all reports for a match (IN_MATCH type, all statuses) - for Tournament Leader
    @Query("SELECT r FROM Report r " +
           "WHERE r.match.id = :matchId " +
           "AND r.type = 'IN_MATCH' " +
           "ORDER BY r.createdDate DESC")
    List<Report> findAllInMatchReportsByMatchId(@Param("matchId") Long matchId);

    // Find unread reports for a match (IN_MATCH type, PENDING status, isRead = false or null)
    @Query("SELECT r FROM Report r " +
           "WHERE r.match.id = :matchId " +
           "AND r.type = 'IN_MATCH' " +
           "AND r.status = 'PENDING' " +
           "AND (r.isRead = false OR r.isRead IS NULL) " +
           "ORDER BY r.createdDate DESC")
    List<Report> findUnreadInMatchReportsByMatchId(@Param("matchId") Long matchId);

    // Count unread reports for a match
    @Query("SELECT COUNT(r) FROM Report r " +
           "WHERE r.match.id = :matchId " +
           "AND r.type = 'IN_MATCH' " +
           "AND r.status = 'PENDING' " +
           "AND (r.isRead = false OR r.isRead IS NULL)")
    long countUnreadReportsByMatchId(@Param("matchId") Long matchId);
}
