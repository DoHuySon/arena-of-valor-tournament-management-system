package com.g96.base.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.g96.base.model.RestResponse;
import com.g96.base.model.User;
import com.g96.base.dto.TeamDTO;
import com.g96.base.dto.TeamDetailDTO;
import com.g96.base.dto.TeamEligibilityOverviewDTO;
import com.g96.base.dto.TeamInviteDTO;
import com.g96.base.dto.TeamInviteHistoryDTO;
import com.g96.base.dto.TeamMemberEligibilityDTO;
import com.g96.base.dto.UpdateTeamInfoDTO;
import com.g96.base.service.ITeamService;
import com.g96.base.service.IUserService;
import com.g96.base.service.Impl.TeamInteractionService;
import com.g96.base.dto.MyTeamListDTO;
import com.g96.base.dto.SentInvitationDTO;
import com.g96.base.dto.TeamInvitationDetailDTO;
import com.g96.base.dto.InteractionHistoryDTO;
import com.g96.base.dto.InvitationResponseDTO;
import com.g96.base.dto.UpdateTeamRolesDTO;

import jakarta.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/api/teams")
@PreAuthorize("hasAuthority('PLAYER')")
public class TeamController {

    private final ITeamService teamService;
    private final IUserService userService;
    private final TeamInteractionService teamInteractionService;

    public TeamController(ITeamService teamService, IUserService userService,
            TeamInteractionService teamInteractionService) {
        this.teamService = teamService;
        this.userService = userService;
        this.teamInteractionService = teamInteractionService;
    }

    // Get my team info
    @GetMapping("/my-team")
    public ResponseEntity<RestResponse<TeamDTO>> getMyTeam() {
        User user = userService.getAuthenticatedUser();
        return ResponseEntity.ok(new RestResponse<TeamDTO>(200, "Success", teamService.getMyTeam(user)));
    }

    // Lấy danh sách các team của mình
    @GetMapping("/my-teams")
    public ResponseEntity<RestResponse<List<MyTeamListDTO>>> getMyTeams() {
        User user = userService.getAuthenticatedUser();
        List<MyTeamListDTO> teams = teamService.getMyTeams(user);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", teams));
    }

    @GetMapping("/my-teams-eligibility/{tournamentId}")
    public ResponseEntity<RestResponse<org.springframework.data.domain.Page<TeamEligibilityOverviewDTO>>> getMyTeamsEligibility(
            @PathVariable Long tournamentId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        User user = userService.getAuthenticatedUser();
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(page, size);
        org.springframework.data.domain.Page<TeamEligibilityOverviewDTO> result = teamService.getMyTeamsEligibility(user, tournamentId, pageable);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", result));
    }

    // Create a new team
    @PostMapping
    public ResponseEntity<RestResponse<TeamDTO>> createTeam(@RequestBody @Valid TeamDTO teamDTO) {
        User user = userService.getAuthenticatedUser();
        return ResponseEntity.ok(new RestResponse<TeamDTO>(200, "Success", teamService.createTeam(teamDTO, user)));
    }

    // Invite member to team
    @PostMapping("/invite")
    public ResponseEntity<RestResponse<String>> inviteMember(@RequestBody @Valid TeamInviteDTO inviteDTO) {
        User user = userService.getAuthenticatedUser();
        teamService.inviteMember(inviteDTO, user);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", "Invitation sent successfully"));
    }

    // Respond to team invitation (đồng ý hoặc từ chối)
    @PostMapping("/invites/{inviteId}/response")
    public ResponseEntity<RestResponse<String>> respondToInvitation(
            @PathVariable Long inviteId,
            @RequestBody @Valid InvitationResponseDTO responseDTO) {
        User user = userService.getAuthenticatedUser();
        teamService.respondToInvitation(inviteId, responseDTO.getAction(), user);

        String message = "accept".equalsIgnoreCase(responseDTO.getAction())
                ? "Invitation accepted successfully"
                : "Invitation declined successfully";
        return ResponseEntity.ok(new RestResponse<>(200, "Success", message));
    }

    // Leave team
    @PostMapping("/{teamId}/leave")
    public ResponseEntity<RestResponse<String>> leaveTeam(@PathVariable Long teamId) {
        User user = userService.getAuthenticatedUser();
        teamService.leaveTeam(teamId, user);
        return ResponseEntity.ok(new RestResponse<String>(200, "Success", "Left team successfully"));
    }

    // Delete team (only for team leader)
    @DeleteMapping("/{teamId}")
    public ResponseEntity<RestResponse<String>> deleteTeam(@PathVariable Long teamId) {
        User user = userService.getAuthenticatedUser();
        teamService.deleteTeam(teamId, user);
        return ResponseEntity.ok(new RestResponse<String>(200, "Success", "Team deleted successfully"));
    }

    // Get detailed list of pending invitations
    @GetMapping("/invites/pending")
    public ResponseEntity<RestResponse<List<TeamInvitationDetailDTO>>> getPendingInvitationsDetail() {
        User user = userService.getAuthenticatedUser();
        List<TeamInvitationDetailDTO> invitations = teamService.getPendingInvitationsDetail(user);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", invitations));
    }

    // Update team member roles
    @PutMapping("/{teamId}/members/roles")
    public ResponseEntity<RestResponse<String>> updateTeamMemberRoles(
            @PathVariable Long teamId,
            @RequestBody @Valid UpdateTeamRolesDTO updateRolesDTO) {
        User user = userService.getAuthenticatedUser();
        teamService.updateTeamMemberRoles(teamId, updateRolesDTO, user);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", "Team member roles updated successfully"));
    }

    // Remove teammate
    @DeleteMapping("/{teamId}/member/{memberId}")
    public ResponseEntity<RestResponse<String>> removeMember(
            @PathVariable Long teamId,
            @PathVariable Long memberId) {
        User user = userService.getAuthenticatedUser();
        teamService.removeMember(teamId, memberId, user);
        return ResponseEntity.ok(new RestResponse<String>(200, "Success", "Removed team member successfully"));
    }

    @GetMapping("/{teamId}/invitation-history")
    public ResponseEntity<RestResponse<List<TeamInviteHistoryDTO>>> getTeamInvitationHistory(
            @PathVariable Long teamId) {
        User user = userService.getAuthenticatedUser();
        List<TeamInviteHistoryDTO> history = teamService.getTeamInvitationHistory(teamId, user);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", history));
    }

    // Get sent invitations of a team (only leader can view)
    @GetMapping("/{teamId}/sent-invitations")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<List<SentInvitationDTO>>> getSentInvitations(
            @PathVariable Long teamId) {
        User user = userService.getAuthenticatedUser();
        List<SentInvitationDTO> sentInvitations = teamService.getSentInvitations(teamId, user);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", sentInvitations));
    }

    // Cancel a pending invitation (only leader can cancel)
    @DeleteMapping("/invites/{inviteId}/cancel")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<String>> cancelInvitation(@PathVariable Long inviteId) {
        User user = userService.getAuthenticatedUser();
        teamService.cancelInvitation(inviteId, user);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", "Invitation cancelled successfully"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<TeamDetailDTO>> getTeamDetails(
            @PathVariable Long id,
            @RequestParam(required = false) Long tournamentId) {
        TeamDetailDTO teamDetails = teamService.getTeamDetails(id, tournamentId);
        return ResponseEntity
                .ok(new RestResponse<>(HttpStatus.OK.value(), "Team details fetched successfully", teamDetails));
    }

    // Cập nhật thông tin team
    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<Void>> updateTeamInfo(@PathVariable Long id,
            @RequestBody UpdateTeamInfoDTO dto) {
        User currentUser = userService.getAuthenticatedUser();
        teamService.updateTeamInfo(id, dto, currentUser);
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Team info updated", null));
    }

    // Chuyển quyền Leader
    @PostMapping("/{teamId}/transfer-leadership")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<Void>> transferLeadership(@PathVariable Long teamId,
            @RequestParam Long newLeaderUserId) {
        User currentUser = userService.getAuthenticatedUser();
        teamService.transferLeadership(teamId, newLeaderUserId, currentUser);
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Leadership transferred", null));
    }

    // Lấy danh sách lời mời đã gửi cho một giải đấu
    @GetMapping("/teams/{teamId}/invites/sent")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<List<SentInvitationDTO>>> getSentInvitations(
            @PathVariable Long teamId,
            @RequestParam Long tournamentId) { // Bắt buộc phải có tournamentId

        User currentUser = userService.getAuthenticatedUser();
        List<SentInvitationDTO> invites = teamService.getSentInvites(teamId, tournamentId, currentUser);
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Sent invitations fetched", invites));
    }

    @GetMapping("/{teamId}/interactions")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<List<InteractionHistoryDTO>>> getHistory(
            @PathVariable Long teamId,
            @RequestParam Long tournamentId) {
        User currentUser = userService.getAuthenticatedUser();
        List<InteractionHistoryDTO> history = teamInteractionService.getInteractionHistory(teamId, tournamentId,
                currentUser);
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Interaction history fetched", history));
    }

    @GetMapping("/{teamId}/check-eligibility")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<TeamMemberEligibilityDTO>> checkTeamMemberEligibility(
            @PathVariable Long teamId,
            @RequestParam Long tournamentId) {
        TeamMemberEligibilityDTO result = teamService.getTeamMemberEligibility(teamId, tournamentId);
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Team member eligibility checked", result));
    }

    // Get pending join requests count for team
    @GetMapping("/{teamId}/join-requests/pending/count")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<Long>> getPendingJoinRequestsCount(@PathVariable Long teamId) {
        Long count = teamService.getPendingJoinRequestsCount(teamId);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", count));
    }

    // Get current tournament for team
    @GetMapping("/{teamId}/current-tournament")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<com.g96.base.dto.TeamCurrentTournamentDTO>> getCurrentTournament(
            @PathVariable Long teamId) {
        com.g96.base.dto.TeamCurrentTournamentDTO tournament = teamService.getCurrentTournament(teamId);
        if (tournament == null) {
            return ResponseEntity.ok(new RestResponse<>(200, "No active tournament", null));
        }
        return ResponseEntity.ok(new RestResponse<>(200, "Success", tournament));
    }

    // Get upcoming matches for team
    @GetMapping("/{teamId}/upcoming-matches")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<List<com.g96.base.dto.UpcomingMatchDTO>>> getUpcomingMatches(
            @PathVariable Long teamId,
            @RequestParam(defaultValue = "3") int limit) {
        List<com.g96.base.dto.UpcomingMatchDTO> matches = teamService.getUpcomingMatches(teamId, limit);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", matches));
    }

    @GetMapping("/history")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<List<com.g96.base.dto.TeamHistoryDTO>>> getMyTeamHistory() {
        User user = userService.getAuthenticatedUser();
        List<com.g96.base.dto.TeamHistoryDTO> history = teamService.getMyTeamHistory(user);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", history));
    }

    @GetMapping("/{teamId}/registrations")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<List<com.g96.base.dto.TeamRegistrationDTO>>> getTeamRegistrations(
            @PathVariable Long teamId) {
        List<com.g96.base.dto.TeamRegistrationDTO> registrations = teamService.getTeamRegistrations(teamId);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", registrations));
    }

    @GetMapping("/{teamId}/tournament-history")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<List<com.g96.base.dto.TeamTournamentHistoryDTO>>> getTeamTournamentHistory(
            @PathVariable Long teamId) {
        List<com.g96.base.dto.TeamTournamentHistoryDTO> history = teamService.getTeamTournamentHistory(teamId);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", history));
    }

    @GetMapping("/{teamId}/statistics")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<com.g96.base.dto.TeamStatisticsDTO>> getTeamStatistics(
            @PathVariable Long teamId) {
        com.g96.base.dto.TeamStatisticsDTO statistics = teamService.getTeamStatistics(teamId);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", statistics));
    }
}