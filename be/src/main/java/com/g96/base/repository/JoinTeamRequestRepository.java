package com.g96.base.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.g96.base.enums.RequestStatus;
import com.g96.base.model.JoinTeamRequest;
import com.g96.base.model.Team;
import com.g96.base.model.Tournament;
import com.g96.base.model.User;

public interface JoinTeamRequestRepository extends JpaRepository<JoinTeamRequest, Long> {
        List<JoinTeamRequest> findByTeamAndStatusInOrderByCreatedAtDesc(Team team, List<RequestStatus> status);

        // Tìm request của user cho một team trong tournament cụ thể
        Optional<JoinTeamRequest> findByTeamAndRequestedByAndTournament(Team team, User user, Tournament tournament);

        // Lấy tất cả requests của user trong một tournament
        List<JoinTeamRequest> findByRequestedByAndTournamentOrderByCreatedAtDesc(User user, Tournament tournament);

        // Lấy requests của user theo status
        List<JoinTeamRequest> findByRequestedByAndTournamentAndStatusInOrderByCreatedAtDesc(
                        User user, Tournament tournament, List<RequestStatus> statuses);

        // Lấy tất cả requests của user (không phân biệt tournament)
        List<JoinTeamRequest> findByRequestedByOrderByCreatedAtDesc(User user);

        // Kiểm tra xem user có request BLOCKED cho team không
        @Query("SELECT CASE WHEN COUNT(j) > 0 THEN true ELSE false END FROM JoinTeamRequest j " +
                        "WHERE j.team = :team AND j.requestedBy = :user AND j.tournament = :tournament AND j.status = 'BLOCKED'")
        boolean existsBlockedRequest(@Param("team") Team team, @Param("user") User user,
                        @Param("tournament") Tournament tournament);

        // Tìm các request PENDING đã hết hạn (expiredAt < now)
        List<JoinTeamRequest> findByStatusAndExpiredAtBefore(RequestStatus status, LocalDateTime now);

        // Đếm số request PENDING cho một team
        @Query("SELECT COUNT(j) FROM JoinTeamRequest j WHERE j.team.id = :teamId AND j.status = 'PENDING'")
        Long countPendingByTeamId(@Param("teamId") Long teamId);
}
