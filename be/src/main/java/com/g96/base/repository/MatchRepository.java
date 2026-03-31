package com.g96.base.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.g96.base.enums.MatchStatus;
import com.g96.base.model.Bracket;
import com.g96.base.model.Match;

public interface MatchRepository extends JpaRepository<Match, Long> {
        List<Match> findByBracketRound_Bracket_IdOrderByBracketRound_RoundNumberAscMatchOrderAsc(Long bracketId);

        List<Match> findByBracketRound_IdOrderByMatchOrderAsc(Long bracketRoundId);

        List<Match> findByBracketRound_Id(Long bracketRoundId);

        List<Match> findByBracketRound_BracketVersion_Id(Long versionId);

        long countByBracketRound_Bracket(Bracket bracket);

        long countByBracketRound_Id(Long bracketRoundId);

        boolean existsByBracketRound_Bracket(Bracket bracket);

        void deleteByBracketRound_BracketVersion_Id(Long versionId);

        List<Match> findByBracketRound_Bracket_Tournament_Id(Long tournamentId);

        @Query("SELECT DISTINCT m FROM Match m " +
                        "LEFT JOIN FETCH m.teamA ta " +
                        "LEFT JOIN FETCH m.teamB tb " +
                        "LEFT JOIN FETCH m.winner w " +
                        "LEFT JOIN FETCH m.bracketRound br " +
                        "LEFT JOIN FETCH br.bracket b " +
                        "WHERE b.tournament.id = :tournamentId " +
                        "AND b.isSchedulePublished = true " +
                        "ORDER BY br.roundNumber ASC, m.matchOrder ASC")
        List<Match> findByTournamentIdWithDetails(@Param("tournamentId") Long tournamentId);

        @Query("SELECT m FROM Match m " +
                        "LEFT JOIN FETCH m.teamA " +
                        "LEFT JOIN FETCH m.teamB " +
                        "LEFT JOIN FETCH m.winner " +
                        "LEFT JOIN FETCH m.referee r " +
                        "LEFT JOIN FETCH r.user " +
                        "LEFT JOIN FETCH m.bracketRound br " +
                        "LEFT JOIN FETCH br.bracketVersion bv " +
                        "LEFT JOIN FETCH bv.bracket b " +
                        "LEFT JOIN FETCH b.tournament " +
                        "LEFT JOIN FETCH m.matchSchedules " +
                        "WHERE m.id = :matchId")
        Optional<Match> findByIdWithDetails(@Param("matchId") Long matchId);

        @Query("SELECT DISTINCT m FROM Match m " +
                        "LEFT JOIN FETCH m.matchSchedules ms " +
                        "LEFT JOIN FETCH m.teamA ta " +
                        "LEFT JOIN FETCH m.teamB tb " +
                        "LEFT JOIN FETCH m.bracketRound br " +
                        "LEFT JOIN FETCH br.bracket b " +
                        "LEFT JOIN FETCH b.tournament t " +
                        "WHERE (ta.team.id = :teamId OR tb.team.id = :teamId) " +
                        "AND (m.status = 'pending' OR m.status = 'waiting' OR m.status = 'running') " +
                        "AND b.isSchedulePublished = true " +
                        "AND t.status NOT IN ('FINISHED', 'CANCELLED') " +
                        "ORDER BY br.roundNumber DESC, m.matchOrder ASC")
        List<Match> findUpcomingMatchesByTeamId(@Param("teamId") Long teamId, Pageable pageable);

        // Đếm tổng số trận được phân công cho tournament_referee (kể cả đã và chưa diễn
        // ra)
        @Query("SELECT COUNT(m) FROM Match m " +
                        "WHERE m.referee.id = :tournamentRefereeId")
        Integer countByTournamentRefereeId(@Param("tournamentRefereeId") Long tournamentRefereeId);

        // Đếm số trận CHƯA diễn ra (chưa có winner)
        @Query("SELECT COUNT(m) FROM Match m " +
                        "WHERE m.referee.id = :tournamentRefereeId " +
                        "AND m.winner IS NULL")
        Integer countActiveMatchesByTournamentRefereeId(@Param("tournamentRefereeId") Long tournamentRefereeId);

        // Tìm tất cả matches CHƯA diễn ra của tournament_referee (để xóa referee khi
        // disable)
        @Query("SELECT m FROM Match m " +
                        "LEFT JOIN FETCH m.teamA " +
                        "LEFT JOIN FETCH m.teamB " +
                        "LEFT JOIN FETCH m.bracketRound br " +
                        "LEFT JOIN FETCH br.bracketVersion bv " +
                        "LEFT JOIN FETCH bv.bracket b " +
                        "LEFT JOIN FETCH b.tournament " +
                        "WHERE m.referee.id = :tournamentRefereeId " +
                        "AND m.winner IS NULL " +
                        "ORDER BY br.roundNumber ASC, m.matchOrder ASC")
        List<Match> findActiveMatchesByTournamentRefereeId(@Param("tournamentRefereeId") Long tournamentRefereeId);

        // Tìm TẤT CẢ matches được phân công cho tournament_referee (kể cả đã và chưa
        // diễn ra)
        @Query("SELECT DISTINCT m FROM Match m " +
                        "LEFT JOIN FETCH m.teamA ta " +
                        "LEFT JOIN FETCH m.teamB tb " +
                        "LEFT JOIN FETCH m.winner w " +
                        "JOIN FETCH m.bracketRound br " +
                        "JOIN FETCH br.bracketVersion bv " +
                        "JOIN FETCH bv.bracket b " +
                        "JOIN FETCH b.tournament t " +
                        "WHERE m.referee.id = :tournamentRefereeId " +
                        "ORDER BY br.roundNumber ASC, m.matchOrder ASC")
        List<Match> findAllMatchesByTournamentRefereeId(@Param("tournamentRefereeId") Long tournamentRefereeId);

        // Find ALL matches assigned to multiple tournament referees
        @Query("SELECT DISTINCT m FROM Match m " +
                        "LEFT JOIN FETCH m.teamA ta " +
                        "LEFT JOIN FETCH m.teamB tb " +
                        "LEFT JOIN FETCH m.winner w " +
                        "JOIN FETCH m.bracketRound br " +
                        "JOIN FETCH br.bracketVersion bv " +
                        "JOIN FETCH bv.bracket b " +
                        "JOIN FETCH b.tournament t " +
                        "WHERE m.referee.id IN :tournamentRefereeIds " +
                        "ORDER BY br.roundNumber ASC, m.matchOrder ASC")
        List<Match> findAllMatchesByTournamentRefereeIds(
                        @Param("tournamentRefereeIds") List<Long> tournamentRefereeIds);

        List<Match> findByStatus(MatchStatus status);

        /**
         * Fetch all matches across all tournaments with full tournament info.
         * Optimized for global match results display.
         */
        @Query("SELECT DISTINCT m FROM Match m " +
                        "LEFT JOIN FETCH m.teamA ta " +
                        "LEFT JOIN FETCH m.teamB tb " +
                        "LEFT JOIN FETCH m.winner w " +
                        "LEFT JOIN FETCH m.bracketRound br " +
                        "LEFT JOIN FETCH br.bracket b " +
                        "LEFT JOIN FETCH b.tournament t " +
                        "LEFT JOIN FETCH m.matchSchedules ms " +
                        "LEFT JOIN FETCH ms.scheduleVersion sv " +
                        "WHERE b.isSchedulePublished = true " +
                        "ORDER BY m.status ASC, br.roundNumber ASC, m.matchOrder ASC")
        List<Match> findAllWithTournamentInfo();

}
