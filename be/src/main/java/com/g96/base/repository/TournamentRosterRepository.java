package com.g96.base.repository;

import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRoster;
import com.g96.base.model.User;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TournamentRosterRepository extends JpaRepository<TournamentRoster, Long> {

       @Query("SELECT CASE WHEN EXISTS (" +
                     "SELECT 1 FROM TournamentRoster tr " +
                     "WHERE tr.user = :user " +
                     "AND tr.tournamentRegistration.tournament = :tournament " +
                     "AND tr.tournamentRegistration.status IN ('CONFIRMED')" +
                     ") THEN true ELSE false END")
       boolean existsInActiveRosterForTournament(@Param("user") User user, @Param("tournament") Tournament tournament);
       @Query("SELECT tr FROM TournamentRoster tr " +
                     "LEFT JOIN FETCH tr.user " +
                     "LEFT JOIN FETCH tr.tournamentRegistration reg " +
                     "LEFT JOIN FETCH reg.tournament " +
                     "WHERE tr.user = :user " +
                     "AND reg.tournament = :tournament " +
                     "AND reg.status IN ('CONFIRMED')")
       Optional<TournamentRoster> findByUserAndTournament(@Param("user") User user,
                     @Param("tournament") Tournament tournament);

       @Query("SELECT COUNT(tr) FROM TournamentRoster tr " +
                     "JOIN tr.tournamentRegistration reg " +
                     "JOIN reg.tournament t " +
                     "WHERE tr.user = :user " +
                     "AND t.id != :excludeTournamentId " +
                     "AND reg.status IN ('CONFIRMED') " +
                     "AND function('date', t.registrationOpenDate) <= :endDate " +
                     "AND function('date', t.endDate) >= :startDate")
       long countConflictingRosters(@Param("user") User user,
                     @Param("excludeTournamentId") Long excludeTournamentId,
                     @Param("startDate") LocalDate startDate,
                     @Param("endDate") LocalDate endDate);

                     @Query("SELECT DISTINCT tr FROM TournamentRoster tr " +
                     "LEFT JOIN FETCH tr.user " +
                     "LEFT JOIN FETCH tr.tournamentRegistration reg " +
                     "LEFT JOIN FETCH reg.tournament t " +
                     "WHERE tr.user = :user " +
                     "AND t.id != :excludeTournamentId " +
                     "AND reg.status IN ('CONFIRMED') " +
                     "AND function('date', t.registrationOpenDate) <= :endDate " +
                     "AND function('date', t.endDate) >= :startDate")
       List<TournamentRoster> findConflictingRostersByUser(@Param("user") User user,
                     @Param("excludeTournamentId") Long excludeTournamentId,
                     @Param("startDate") LocalDate startDate,
                     @Param("endDate") LocalDate endDate);

       default boolean hasConflictingRosters(User user, Long excludeTournamentId,
                     LocalDate startDate, LocalDate endDate) {
              return countConflictingRosters(user, excludeTournamentId, startDate, endDate) > 0;
       }

       boolean existsByTournamentRegistrationAndUser(TournamentRegistration registration, User user);

       @Query("""
                     SELECT COUNT(DISTINCT tr.tournamentRegistration.tournament.id)
                     FROM TournamentRoster tr
                     WHERE tr.user.id = :userId
                     """)
       int countDistinctTournamentsByUserId(@Param("userId") Long userId);

       // Lấy danh sách roster theo registrationId
       List<TournamentRoster> findByTournamentRegistrationId(Long registrationId);

       List<TournamentRoster> findByUserId(Long userId);

       // For referee check-in
       @Query("SELECT COUNT(tr) FROM TournamentRoster tr WHERE tr.tournamentRegistration.id = :registrationId")
       int countByRegistrationId(@Param("registrationId") Long registrationId);

       @Query("SELECT tr FROM TournamentRoster tr " +
                     "LEFT JOIN FETCH tr.user " +
                     "WHERE tr.tournamentRegistration.id = :registrationId " +
                     "ORDER BY tr.position ASC")
       List<TournamentRoster> findByRegistrationIdOrderByPositionAsc(@Param("registrationId") Long registrationId);

       // Query rosters by tournamentId with CONFIRMED status
       @Query("SELECT tr FROM TournamentRoster tr " +
                     "JOIN FETCH tr.tournamentRegistration reg " +
                     "JOIN FETCH reg.team " +
                     "JOIN FETCH reg.tournament t " +
                     "WHERE t.id = :tournamentId " +
                     "AND reg.status = 'CONFIRMED'")
       List<TournamentRoster> findByTournamentIdAndConfirmedStatus(@Param("tournamentId") Long tournamentId);

       // Find rosters by user and tournament for feedback
       @Query("SELECT tr FROM TournamentRoster tr " +
                     "LEFT JOIN FETCH tr.tournamentRegistration reg " +
                     "LEFT JOIN FETCH reg.tournament t " +
                     "WHERE tr.user.id = :userId " +
                     "AND reg.tournament.id = :tournamentId " +
                     "AND reg.status = 'CONFIRMED'")
       List<TournamentRoster> findByUserIdAndTournamentId(@Param("userId") Long userId,
                     @Param("tournamentId") Long tournamentId);

       // Get all rosters for a tournament (all CONFIRMED registrations)
       @Query("SELECT tr FROM TournamentRoster tr " +
                     "LEFT JOIN FETCH tr.user " +
                     "LEFT JOIN FETCH tr.tournamentRegistration reg " +
                     "WHERE reg.tournament.id = :tournamentId " +
                     "AND reg.status = 'CONFIRMED'")
       List<TournamentRoster> findByTournamentId(@Param("tournamentId") Long tournamentId);

       // Count participants in a tournament
       @Query("SELECT COUNT(DISTINCT tr.user.id) FROM TournamentRoster tr " +
                     "WHERE tr.tournamentRegistration.tournament.id = :tournamentId " +
                     "AND tr.tournamentRegistration.status = 'CONFIRMED'")
       Long countByTournamentId(@Param("tournamentId") Long tournamentId);

       // Find rosters by team ID
       @Query("SELECT tr FROM TournamentRoster tr " +
                     "LEFT JOIN FETCH tr.user " +
                     "LEFT JOIN FETCH tr.tournamentRegistration reg " +
                     "LEFT JOIN FETCH reg.team " +
                     "WHERE reg.team.id = :teamId")
       List<TournamentRoster> findByTeamId(@Param("teamId") Long teamId);
}
