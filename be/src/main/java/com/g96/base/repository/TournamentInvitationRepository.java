package com.g96.base.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.g96.base.enums.TeamMemberStatus;
import com.g96.base.model.TournamentInvitation;
import com.g96.base.model.TournamentInvitation.InvitationStatus;

public interface TournamentInvitationRepository extends JpaRepository<TournamentInvitation, Long> {

        List<TournamentInvitation> findByUserIdAndStatus(Long userId, InvitationStatus status);

        List<TournamentInvitation> findByUserIdAndTournamentIdOrderBySentDateDesc(Long userId, Long tournamentId);

        List<TournamentInvitation> findByUserIdAndTournamentIdAndStatus(
                        Long userId, Long tournamentId, InvitationStatus status);

        boolean existsByTeamIdAndUserIdAndTournamentIdAndStatus(
                        Long teamId, Long userId, Long tournamentId, InvitationStatus status);

        @Query("""
                        SELECT ti FROM TournamentInvitation ti
                        WHERE ti.user.id = :userId
                        AND ti.status = 'PENDING'
                        AND (ti.expiredDate IS NULL OR ti.expiredDate > CURRENT_TIMESTAMP)
                        ORDER BY ti.sentDate DESC
                        """)
        List<TournamentInvitation> findPendingInvitationsByUserId(@Param("userId") Long userId);

        List<TournamentInvitation> findByTeamIdAndTournamentIdOrderBySentDateDesc(Long teamId, Long tournamentId);

        // Lấy invitations theo team, tournament và danh sách status
        List<TournamentInvitation> findByTeamIdAndTournamentIdAndStatusIn(
                        Long teamId, Long tournamentId, java.util.List<InvitationStatus> statuses);

        // Lấy tất cả invitation của team trong tournament
        List<TournamentInvitation> findByTeamIdAndTournamentId(Long teamId, Long tournamentId);

        // Lấy invitation cụ thể của một user trong team và tournament
        TournamentInvitation findByTeamIdAndUserIdAndTournamentId(Long teamId, Long userId, Long tournamentId);

        List<TournamentInvitation> findByTeamIdAndTournamentIdAndStatus(
                        Long teamId, Long tournamentId, InvitationStatus status);

        @Query("""
                        SELECT ti FROM TournamentInvitation ti
                        WHERE ti.team.id = :teamId
                        AND ti.user.id = :userId
                        AND ti.tournament.id = :tournamentId
                        AND ti.status = 'PENDING'
                        ORDER BY ti.sentDate DESC
                        """)
        List<TournamentInvitation> findPendingInvitation(
                        @Param("teamId") Long teamId,
                        @Param("userId") Long userId,
                        @Param("tournamentId") Long tournamentId);

        // Find all PENDING invitations for a user in a team (across all tournaments)
        @Query("""
                        SELECT ti FROM TournamentInvitation ti
                        WHERE ti.team.id = :teamId
                        AND ti.user.id = :userId
                        AND ti.status = 'PENDING'
                        """)
        List<TournamentInvitation> findPendingInvitationsByTeamAndUser(
                        @Param("teamId") Long teamId,
                        @Param("userId") Long userId);

        // Find ALL invitations for a user in a team (across all tournaments, regardless
        // of status)
        @Query("""
                        SELECT ti FROM TournamentInvitation ti
                        WHERE ti.team.id = :teamId
                        AND ti.user.id = :userId
                        """)
        List<TournamentInvitation> findAllInvitationsByTeamAndUser(
                        @Param("teamId") Long teamId,
                        @Param("userId") Long userId);

        @Query("SELECT ti FROM TournamentInvitation ti " +
                        "JOIN TeamMember tm ON ti.user = tm.user AND ti.team = tm.team " +
                        "WHERE ti.team.id = :teamId " +
                        "AND ti.tournament.id = :tournamentId " +
                        "AND ti.status = :invitationStatus " +
                        "AND tm.status = :teamMemberStatus")
        List<TournamentInvitation> findAcceptedInvitationsFromActiveMembers(
                        @Param("teamId") Long teamId,
                        @Param("tournamentId") Long tournamentId,
                        @Param("invitationStatus") TournamentInvitation.InvitationStatus invitationStatus,
                        @Param("teamMemberStatus") TeamMemberStatus teamMemberStatus);
}
