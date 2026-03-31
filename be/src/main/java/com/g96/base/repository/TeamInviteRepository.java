package com.g96.base.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.g96.base.enums.InviteStatus;
import com.g96.base.model.Team;
import com.g96.base.model.TeamInvite;
import com.g96.base.model.Tournament;

public interface TeamInviteRepository extends JpaRepository<TeamInvite, Long> {
  List<TeamInvite> findAllByEmailAndStatus(String email, InviteStatus status);

  // Used to check for duplicate invitations within a specific tournament context
  boolean existsByTeamAndEmailAndTournamentAndStatus(Team team, String email, Tournament tournament,
      InviteStatus status);

  List<TeamInvite> findByTeamAndTournamentIdAndStatus(Team team, Long tournamentId, InviteStatus status);

  List<TeamInvite> findAllByTeamAndTournamentIdAndStatusIn(Team team, Long tournamentId, List<InviteStatus> statuses);

  // Tìm tất cả lời mời theo team và status
  List<TeamInvite> findAllByTeamAndStatus(Team team, InviteStatus status);

  // Tìm tất cả lời mời theo teamId và status
  List<TeamInvite> findAllByTeam_IdAndStatus(Long teamId, InviteStatus status);

  // Tìm các email đã từng từ chối/hết hạn lời mời và không có lời mời nào đang
  // PENDING hoặc ACCEPTED
  @Query("""
      SELECT ti.email
      FROM TeamInvite ti
      WHERE ti.team.id = :teamId
        AND ti.id = (
            SELECT MAX(ti2.id)
            FROM TeamInvite ti2
            WHERE ti2.team.id = :teamId
              AND ti2.email = ti.email
        )
        AND (ti.status = 'DECLINED' OR ti.status = 'EXPIRED')
      """)
  List<String> findEmailsWithLatestDeclinedOrExpiredInvites(@Param("teamId") Long teamId);

  // Lấy lời mời mới nhất cho mỗi email theo teamId
  @Query("""
      SELECT ti
      FROM TeamInvite ti
      WHERE ti.team.id = :teamId
        AND ti.id = (
            SELECT MAX(ti2.id)
            FROM TeamInvite ti2
            WHERE ti2.team.id = :teamId
              AND ti2.email = ti.email
        )
      ORDER BY ti.createdAt DESC
      """)
  List<TeamInvite> findLatestInvitationsByTeamIdGroupByEmail(@Param("teamId") Long teamId);

  // Lấy lời mời mới nhất của mỗi email, chỉ lấy những lời mời không có status
  // ACCEPTED
  @Query("""
      SELECT ti
      FROM TeamInvite ti
      WHERE ti.team.id = :teamId
        AND ti.status != 'ACCEPTED'
        AND ti.id = (
            SELECT MAX(ti2.id)
            FROM TeamInvite ti2
            WHERE ti2.team.id = :teamId
              AND ti2.email = ti.email
        )
      ORDER BY ti.createdAt DESC
      """)
  List<TeamInvite> findNonAcceptedInvitationsByTeamId(@Param("teamId") Long teamId);

  // === Tournament-specific invite queries ===

  // Tìm lời mời theo email và tournamentId (cho tournament-specific invites)
  List<TeamInvite> findByEmailAndTournamentIdOrderByCreatedAtDesc(String email, Long tournamentId);

  // Tìm lời mời theo email, tournamentId và status
  List<TeamInvite> findByEmailAndTournamentIdAndStatusInOrderByCreatedAtDesc(
      String email, Long tournamentId, List<InviteStatus> statuses);

}
