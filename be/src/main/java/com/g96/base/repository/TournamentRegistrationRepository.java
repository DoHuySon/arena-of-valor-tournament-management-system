package com.g96.base.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.g96.base.model.Team;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegistration.RegistrationStatus;

import jakarta.persistence.LockModeType;

public interface TournamentRegistrationRepository extends JpaRepository<TournamentRegistration, Long> {

    // Đếm số đội đã đăng ký (tất cả status)
    long countByTournament(Tournament tournament);

    // Đếm số đội đã CONFIRMED (đã thanh toán và xác nhận)
    long countByTournamentAndStatus(Tournament tournament, RegistrationStatus status);

    List<TournamentRegistration> findByTournamentAndStatusIn(Tournament tournament,
            List<RegistrationStatus> statuses);

    Optional<TournamentRegistration> findByTeamAndTournament(Team team, Tournament tournament);

    @Query("SELECT tr FROM TournamentRegistration tr " +
            "JOIN TeamMember tm ON tm.team = tr.team " +
            "WHERE tm.user.id = :userId AND tr.tournament.id = :tournamentId " +
            "AND tm.status = 'ACTIVE' " +
            "AND tr.status IN ('PENDING', 'CONFIRMED')")
    Optional<TournamentRegistration> findByUserIdAndTournamentId(@Param("userId") Long userId,
            @Param("tournamentId") Long tournamentId);

    @Query("SELECT tr FROM TournamentRegistration tr " +
            "JOIN TeamMember tm ON tm.team = tr.team " +
            "WHERE tm.user.id = :userId AND tr.tournament.id = :tournamentId " +
            "AND tm.status = 'ACTIVE' " +
            "AND tr.status IN ('PENDING', 'CONFIRMED')")
    Optional<TournamentRegistration> findByUserIdAndTournamentIdConfirm(@Param("userId") Long userId,
            @Param("tournamentId") Long tournamentId);

    @Query("SELECT tr FROM TournamentRegistration tr " +
            "JOIN TeamMember tm ON tm.team = tr.team " +
            "WHERE tm.user.id = :userId AND tr.tournament.id = :tournamentId " +
            "AND tm.status = 'ACTIVE' AND tr.status IN :statuses")
    Optional<TournamentRegistration> findByUserIdAndTournamentIdAndStatus(@Param("userId") Long userId,
            @Param("tournamentId") Long tournamentId,
            @Param("statuses") RegistrationStatus statuses);

    List<TournamentRegistration> findByTournamentId(Long tournamentId);

    Optional<TournamentRegistration> findByTournamentIdAndTeamId(Long tournamentId, Long teamId);

    List<TournamentRegistration> findByTournamentIdAndTeamIdAndStatusIn(
            long tournamentId, long teamId, List<RegistrationStatus> statuses);

    @Query("SELECT CASE WHEN EXISTS (" +
            "SELECT 1 FROM TournamentRoster r " +
            "WHERE r.user.id = :userId " +
            "AND r.tournamentRegistration.tournament.id = :tournamentId " +
            "AND r.tournamentRegistration.status = 'CONFIRMED'" +
            ") OR EXISTS (" +
            "SELECT 1 FROM TournamentRegistration tr " +
            "JOIN TeamMember tm ON tm.team.id = tr.team.id " +
            "WHERE tr.tournament.id = :tournamentId " +
            "AND tm.user.id = :userId " +
            "AND tm.status = 'ACTIVE' " +
            "AND tr.status IN ('PENDING')" +
            ") THEN true ELSE false END")
    boolean isUserAlreadyInAnyTeamForTournament(@Param("tournamentId") Long tournamentId,
            @Param("userId") Long userId);

    // Check if user has CONFIRMED registration in this tournament (block condition)
    @Query("SELECT CASE WHEN EXISTS (" +
            "SELECT 1 FROM TournamentRoster r " +
            "WHERE r.user.id = :userId " +
            "AND r.tournamentRegistration.tournament.id = :tournamentId " +
            "AND r.tournamentRegistration.status = 'CONFIRMED'" +
            ") THEN true ELSE false END")
    boolean isUserConfirmedInTournament(@Param("tournamentId") Long tournamentId,
            @Param("userId") Long userId);

    // Check if user has PENDING registration in this tournament (warning condition)
    @Query("SELECT CASE WHEN EXISTS (" +
            "SELECT 1 FROM TournamentRegistration tr " +
            "JOIN TeamMember tm ON tm.team.id = tr.team.id " +
            "WHERE tr.tournament.id = :tournamentId " +
            "AND tm.user.id = :userId " +
            "AND tm.status = 'ACTIVE' " +
            "AND tr.status = 'PENDING'" +
            ") THEN true ELSE false END")
    boolean isUserPendingInTournament(@Param("tournamentId") Long tournamentId,
            @Param("userId") Long userId);

    @Query("""
            SELECT CASE WHEN EXISTS (
                SELECT 1 FROM TournamentRoster r
                WHERE r.user.id = :userId
                AND r.tournamentRegistration.tournament.id = :tournamentId
                AND r.tournamentRegistration.status = 'CONFIRMED'
                AND r.tournamentRegistration.team.id <> :currentTeamId
            )
            OR EXISTS (
                SELECT 1 FROM TournamentRegistration tr
                JOIN TeamMember tm ON tm.team.id = tr.team.id
                WHERE tr.tournament.id = :tournamentId
                AND tm.user.id = :userId
                AND tm.status = 'ACTIVE'
                AND tr.status IN ('PENDING')
                AND tr.team.id <> :currentTeamId
            )
            THEN true ELSE false END
            """)
    boolean isUserAlreadyInAnyTeamForTournamentExcluding(
            @Param("userId") Long userId,
            @Param("tournamentId") Long tournamentId,
            @Param("currentTeamId") Long currentTeamId);

    @Query("""
            SELECT CASE WHEN EXISTS (
                SELECT 1 FROM TournamentRoster r
                WHERE r.user.id = :userId
                AND r.tournamentRegistration.tournament.id = :tournamentId
                AND r.tournamentRegistration.status = 'CONFIRMED'
                AND r.tournamentRegistration.team.id <> :currentTeamId
            )
            THEN true ELSE false END
            """)
    boolean isUserConfirmedInTournamentExcludingTeam(
            @Param("userId") Long userId,
            @Param("tournamentId") Long tournamentId,
            @Param("currentTeamId") Long currentTeamId);

    @Query("""
            SELECT CASE WHEN EXISTS (
                SELECT 1 FROM TournamentRegistration tr
                JOIN TeamMember tm ON tm.team.id = tr.team.id
                WHERE tr.tournament.id = :tournamentId
                AND tm.user.id = :userId
                AND tm.status = 'ACTIVE'
                AND tr.status = 'PENDING'
                AND tr.team.id <> :currentTeamId
            )
            THEN true ELSE false END
            """)
    boolean isUserPendingInTournamentExcludingTeam(
            @Param("userId") Long userId,
            @Param("tournamentId") Long tournamentId,
            @Param("currentTeamId") Long currentTeamId);

    boolean existsByTournamentIdAndTeamNameAndStatusAndIdNot(
            Long tournamentId,
            String teamName,
            RegistrationStatus status,
            Long excludeRegistrationId);

    List<TournamentRegistration> findByTournamentIdAndStatus(
            Long tournamentId, RegistrationStatus status);

    @Query("SELECT tr FROM TournamentRegistration tr " +
            "JOIN FETCH tr.team t " +
            "JOIN FETCH t.createdBy " +
            "WHERE tr.id = :registrationId")
    Optional<TournamentRegistration> findByIdWithTeamAndCreator(@Param("registrationId") Long registrationId);

    @Query("SELECT tr FROM TournamentRegistration tr " +
            "WHERE tr.team.id = :teamId " +
            "ORDER BY tr.registrationDate DESC")
    List<TournamentRegistration> findByTeamIdOrderByRegistrationDateDesc(@Param("teamId") Long teamId);

    @Query("SELECT COUNT(tr) FROM TournamentRegistration tr " +
            "WHERE tr.team.id = :teamId AND tr.status = 'CONFIRMED'")
    long countConfirmedRegistrationsByTeamId(@Param("teamId") Long teamId);

    List<TournamentRegistration> findAllByIdIn(List<Long> registrationIds);

    @Query("SELECT tr FROM TournamentRegistration tr " +
            "WHERE tr.team.id = :teamId AND tr.status IN :statuses")
    List<TournamentRegistration> findByTeamIdAndStatusIn(@Param("teamId") Long teamId,
            @Param("statuses") List<RegistrationStatus> statuses);

    @Query("SELECT tr FROM TournamentRegistration tr " +
            "WHERE tr.team.id = :teamId " +
            "AND tr.tournament.id = :tournamentId " +
            "AND tr.status IN ('CONFIRMED')")
    Optional<TournamentRegistration> findByTeamIdAndTournamentId(
            @Param("teamId") Long teamId,
            @Param("tournamentId") Long tournamentId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT r FROM TournamentRegistration r
            WHERE r.tournament.id = :tournamentId
            AND r.status = 'CONFIRMED'
            """)
    List<TournamentRegistration> lockConfirmedRegs(long tournamentId);

    long countByTournamentIdAndStatus(Long tournamentId, RegistrationStatus status);

    // Refund-related queries
    @Query("""
            SELECT tr FROM TournamentRegistration tr
            JOIN FETCH tr.tournament t
            JOIN FETCH tr.team team
            WHERE t.status = 'CANCELLED'
            AND tr.status = 'CONFIRMED'
            AND tr.refundStatus = :refundStatus
            AND t.registrationFee IS NOT NULL
            AND t.registrationFee > 0
            ORDER BY tr.registrationDate DESC
            """)
    List<TournamentRegistration> findRefundEligibleRegistrations(
            @Param("refundStatus") com.g96.base.model.TournamentRegistration.RefundStatus refundStatus);

    @Query("""
            SELECT tr FROM TournamentRegistration tr
            JOIN FETCH tr.tournament t
            JOIN FETCH tr.team team
            WHERE t.status = 'CANCELLED'
            AND tr.status = 'CONFIRMED'
            AND t.registrationFee IS NOT NULL
            AND t.registrationFee > 0
            ORDER BY tr.registrationDate DESC
            """)
    List<TournamentRegistration> findAllRefundEligibleRegistrations();

}
