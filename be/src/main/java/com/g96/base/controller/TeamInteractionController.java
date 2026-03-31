package com.g96.base.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.g96.base.dto.*;
import com.g96.base.model.RestResponse;
import com.g96.base.model.User;
import com.g96.base.service.IUserService;
import com.g96.base.service.Impl.TeamInteractionService;
import com.g96.base.service.ITeamService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/interactions")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('PLAYER')")
public class TeamInteractionController {

    private final TeamInteractionService interactionService;
    private final ITeamService teamService;
    private final IUserService userService;

    /** ---------- INVITATIONS ---------- */

    @PostMapping("/invite")
    public ResponseEntity<RestResponse<String>> inviteMember(@RequestBody @Valid TeamInviteDTO inviteDTO) {
        User user = userService.getAuthenticatedUser();
        teamService.inviteMember(inviteDTO, user);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", "Invitation sent successfully"));
    }

    @GetMapping("/invites/sent")
    public ResponseEntity<RestResponse<List<SentInvitationDTO>>> getSentInvitations(
            @RequestParam Long teamId, @RequestParam Long tournamentId) {
        User currentUser = userService.getAuthenticatedUser();
        List<SentInvitationDTO> invites = teamService.getSentInvites(teamId, tournamentId, currentUser);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", invites));
    }

    @DeleteMapping("/invites/{inviteId}")
    public ResponseEntity<RestResponse<Void>> cancelInvitation(@PathVariable Long inviteId) {
        User currentUser = userService.getAuthenticatedUser();
        teamService.cancelInvite(inviteId, currentUser);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", null));
    }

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

    /** ---------- JOIN REQUESTS ---------- */

    @GetMapping("/requests/{teamId}")
    public ResponseEntity<RestResponse<List<JoinRequestDTO>>> getJoinRequests(@PathVariable Long teamId) {
        User currentUser = userService.getAuthenticatedUser();
        List<JoinRequestDTO> requests = interactionService.getPendingRequests(teamId, currentUser);
        return ResponseEntity.ok(new RestResponse<>(200, "Success", requests));
    }

    @PostMapping("/requests/{requestId}/respond")
    public ResponseEntity<RestResponse<Void>> respondToRequest(
            @PathVariable Long requestId,
            @Valid @RequestBody RespondToRequestDTO dto) {
        User currentUser = userService.getAuthenticatedUser();
        interactionService.respondToRequest(requestId, dto.getAction(), currentUser);
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Response submitted successfully", null));
    }

    /** ---------- INTERACTION HISTORY ---------- */

    @GetMapping("/history/{teamId}")
    public ResponseEntity<RestResponse<List<InteractionHistoryDTO>>> getInteractionHistory(
            @PathVariable Long teamId, @RequestParam Long tournamentId) {
        User currentUser = userService.getAuthenticatedUser();
        List<InteractionHistoryDTO> history = interactionService.getInteractionHistory(teamId, tournamentId,
                currentUser);
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Interaction history fetched", history));
    }
}
