package com.g96.base.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.g96.base.enums.TeamMemberRole;
import com.g96.base.enums.TeamMemberStatus;
import com.g96.base.model.Team;
import com.g96.base.model.TeamMember;
import com.g96.base.model.User;

public interface TeamMemberRepository extends JpaRepository<TeamMember, Long> {
    Optional<TeamMember> findByUserAndStatus(User user, TeamMemberStatus status);

    List<TeamMember> findAllByUserAndStatus(User user, TeamMemberStatus status);

    Optional<TeamMember> findByUserAndTeamAndStatus(User user, Team team, TeamMemberStatus status);

    List<TeamMember> findAllByTeamAndStatus(Team team, TeamMemberStatus status);

    // Cần có phương thức này để tìm leader và các vai trò khác
    List<TeamMember> findByTeamAndRole(Team team, TeamMemberRole role);

    // Phương thức này rất quan trọng để xác thực quyền
    Optional<TeamMember> findByTeamAndUserId(Team team, Long userId);

    // 1. Dùng để tìm một thành viên cụ thể trong một đội
    Optional<TeamMember> findByTeamAndUser(Team team, User user);

    // 2. Dùng để tìm thành viên theo team, user, và trạng thái
    Optional<TeamMember> findByTeamAndUserAndStatus(Team team, User user, TeamMemberStatus status);

    // 3. Dùng để đếm số lượng thành viên theo vai trò và trạng thái
    long countByTeamAndRoleAndStatus(Team team, TeamMemberRole role, TeamMemberStatus status);

    // Used to check if a player is already an active member of a team
    boolean existsByTeamAndUserAndStatus(Team team, User user, TeamMemberStatus status);

    // Used to count the number of active members in a team
    long countByTeamAndStatus(Team team, TeamMemberStatus status);

    boolean existsByUserAndTeamInAndStatus(User user, List<Team> teams, TeamMemberStatus status);

    List<TeamMember> findByTeamId(Long teamId);

    Optional<TeamMember> findByTeamIdAndRole(Long teamId, TeamMemberRole role);

    List<TeamMember> findAllByUser(User user);
}