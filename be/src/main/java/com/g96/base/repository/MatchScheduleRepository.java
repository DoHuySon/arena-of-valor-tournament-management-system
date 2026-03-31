package com.g96.base.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.g96.base.model.MatchSchedule;

public interface MatchScheduleRepository extends JpaRepository<MatchSchedule, Long> {

        Optional<MatchSchedule> findByMatch_Id(Long matchId);

        Optional<MatchSchedule> findByMatch_IdAndScheduleVersion_Id(Long matchId, Long scheduleVersionId);

        @Query("SELECT ms FROM MatchSchedule ms " +
                        "JOIN FETCH ms.match m " +
                        "JOIN FETCH m.bracketRound br " +
                        "JOIN FETCH br.bracketVersion bv " +
                        "JOIN FETCH bv.bracket b " +
                        "JOIN FETCH b.tournament t " +
                        "LEFT JOIN FETCH m.teamA " +
                        "LEFT JOIN FETCH m.teamB " +
                        "LEFT JOIN FETCH ms.venue " +
                        "WHERE m.referee.id = :refereeId " +
                        "ORDER BY ms.matchDate ASC, ms.startTime ASC")
        List<MatchSchedule> findByRefereeIdWithDetails(@Param("refereeId") Long refereeId);

        @Query("SELECT COUNT(ms) FROM MatchSchedule ms " +
                        "JOIN ms.match m " +
                        "WHERE m.referee.id = :refereeId")
        Integer countByRefereeId(@Param("refereeId") Long refereeId);

        @Query("SELECT ms FROM MatchSchedule ms " +
                        "JOIN FETCH ms.match m " +
                        "JOIN FETCH m.bracketRound br " +
                        "JOIN FETCH br.bracketVersion bv " +
                        "JOIN FETCH bv.bracket b " +
                        "JOIN FETCH b.tournament t " +
                        "LEFT JOIN FETCH m.teamA " +
                        "LEFT JOIN FETCH m.teamB " +
                        "WHERE m.referee.id = :refereeId " +
                        "AND ms.matchDate >= CURRENT_DATE " +
                        "ORDER BY ms.matchDate ASC, ms.startTime ASC")
        List<MatchSchedule> findActiveMatchesByRefereeId(@Param("refereeId") Long refereeId);

        @Query("SELECT ms FROM MatchSchedule ms " +
                        "JOIN FETCH ms.match m " +
                        "JOIN FETCH m.bracketRound br " +
                        "JOIN FETCH br.bracketVersion bv " +
                        "JOIN FETCH bv.bracket b " +
                        "JOIN FETCH b.tournament t " +
                        "WHERE t.id = :tournamentId " +
                        "AND ms.matchDate IS NOT NULL " +
                        "AND ms.startTime IS NOT NULL " +
                        "ORDER BY ms.matchDate ASC, ms.startTime ASC")
        List<MatchSchedule> findByTournamentId(@Param("tournamentId") Long tournamentId);

        /**
         * Lấy tất cả match schedules có ngày & giờ, kèm match và tournament,
         * phục vụ cho việc check overdue (không filter theo status).
         */
        @Query("SELECT ms FROM MatchSchedule ms " +
                        "JOIN FETCH ms.match m " +
                        "JOIN FETCH m.bracketRound br " +
                        "JOIN FETCH br.bracketVersion bv " +
                        "JOIN FETCH bv.bracket b " +
                        "JOIN FETCH b.tournament t " +
                        "WHERE ms.matchDate IS NOT NULL " +
                        "AND ms.startTime IS NOT NULL")
        List<MatchSchedule> findAllWithMatchAndTournament();

        /**
         * Lấy match schedules của các tournament đang ONGOING và thuộc schedule version
         * đã publish.
         * Chỉ lấy các schedules thuộc phiên bản published (scheduleVersionId trong
         * bracket).
         */
        @Query("SELECT ms FROM MatchSchedule ms " +
                        "JOIN FETCH ms.match m " +
                        "JOIN FETCH m.bracketRound br " +
                        "JOIN FETCH br.bracketVersion bv " +
                        "JOIN FETCH bv.bracket b " +
                        "JOIN FETCH b.tournament t " +
                        "WHERE t.status = 'ONGOING' " +
                        "AND ms.matchDate IS NOT NULL " +
                        "AND ms.startTime IS NOT NULL " +
                        "AND b.scheduleVersionId = ms.scheduleVersion.id " +
                        "AND b.isSchedulePublished = true")
        List<MatchSchedule> findPublishedSchedulesForOngoingTournaments();
}
