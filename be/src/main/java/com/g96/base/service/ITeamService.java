package com.g96.base.service;

import java.util.List;

import com.g96.base.dto.TeamDTO;
import com.g96.base.dto.TeamDetailDTO;
import com.g96.base.dto.TeamEligibilityOverviewDTO;
import com.g96.base.dto.TeamHistoryDTO;
import com.g96.base.dto.TeamInviteDTO;
import com.g96.base.dto.TeamInviteHistoryDTO;
import com.g96.base.dto.TeamMemberEligibilityDTO;
import com.g96.base.dto.UpdateTeamInfoDTO;
import com.g96.base.dto.UpdateTeamRolesDTO;
import com.g96.base.model.User;
import com.g96.base.dto.MyTeamListDTO;
import com.g96.base.dto.TeamInvitationDetailDTO;
import com.g96.base.dto.SentInvitationDTO;
import com.g96.base.dto.TeamRegistrationDTO;
import com.g96.base.dto.TeamTournamentHistoryDTO;
import com.g96.base.dto.TeamCurrentTournamentDTO;
import com.g96.base.dto.UpcomingMatchDTO;
import com.g96.base.dto.TeamStatisticsDTO;

public interface ITeamService {
    TeamDTO getMyTeam(User user);

    TeamDTO createTeam(TeamDTO teamDTO, User user);

    void inviteMember(TeamInviteDTO inviteDTO, User user);

    void respondToInvitation(Long inviteId, String action, User user);

    void leaveTeam(Long teamId, User user);

    void deleteTeam(Long teamId, User user);

    void removeMember(Long teamId, Long memberId, User user);

    List<TeamInvitationDetailDTO> getPendingInvitationsDetail(User user);

    List<MyTeamListDTO> getMyTeams(User user);

    void updateTeamMemberRoles(Long teamId, UpdateTeamRolesDTO updateRolesDTO, User user);

    List<TeamInviteHistoryDTO> getTeamInvitationHistory(Long teamId, User user);

    List<SentInvitationDTO> getSentInvitations(Long teamId, User user);

    void cancelInvitation(Long inviteId, User user);

    TeamDetailDTO getTeamDetails(Long teamId, Long tournamentId);

    void cancelInvite(Long inviteId, User currentUser);

    void transferLeadership(Long teamId, Long newLeaderUserId, User currentUser);

    void updateTeamInfo(Long id, UpdateTeamInfoDTO dto, User currentUser);

    void inviteMemberToTournament(Long teamId, Long tournamentId, Long targetUserId, User currentUser);

    List<SentInvitationDTO> getSentInvites(Long teamId, Long tournamentId, User currentUser);

    List<TeamEligibilityOverviewDTO> getMyTeamsEligibility(User user, Long tournamentId);
    org.springframework.data.domain.Page<TeamEligibilityOverviewDTO> getMyTeamsEligibility(User user, Long tournamentId, org.springframework.data.domain.Pageable pageable);

    TeamMemberEligibilityDTO getTeamMemberEligibility(Long teamId, Long tournamentId);

    TeamCurrentTournamentDTO getCurrentTournament(Long teamId);

    Long getPendingJoinRequestsCount(Long teamId);

    List<UpcomingMatchDTO> getUpcomingMatches(Long teamId, int limit);

    List<TeamHistoryDTO> getMyTeamHistory(User user);

    List<TeamRegistrationDTO> getTeamRegistrations(Long teamId);

    List<TeamTournamentHistoryDTO> getTeamTournamentHistory(Long teamId);

    TeamStatisticsDTO getTeamStatistics(Long teamId);
}