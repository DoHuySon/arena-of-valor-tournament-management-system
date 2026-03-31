package com.g96.base.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.TournamentInvitationDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.model.User;
import com.g96.base.model.TournamentInvitation;
import com.g96.base.service.Impl.TournamentInvitationService;
import com.g96.base.service.Impl.UserService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/tournament-invitations")
@RequiredArgsConstructor
public class TournamentInvitationController {

    private final TournamentInvitationService invitationService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<RestResponse<List<TournamentInvitationDTO>>> getInvitationsByTeamAndTournament(
            @RequestParam Long teamId,
            @RequestParam Long tournamentId) {
        try {
            List<TournamentInvitationDTO> invitations = invitationService
                    .getInvitationsByTeamAndTournament(teamId, tournamentId);

            RestResponse<List<TournamentInvitationDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get tournament invitations successfully");
            response.setData(invitations);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<TournamentInvitationDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error fetching invitations: " + e.getMessage());

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/pending")
    public ResponseEntity<RestResponse<List<TournamentInvitationDTO>>> getPendingInvitations() {
        try {
            User currentUser = userService.getAuthenticatedUser();
            List<TournamentInvitationDTO> invitations = invitationService.getPendingInvitations(currentUser.getId());

            RestResponse<List<TournamentInvitationDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get pending tournament invitations successfully");
            response.setData(invitations);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<TournamentInvitationDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error fetching invitations: " + e.getMessage());

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/{id}/respond")
    public ResponseEntity<RestResponse<TournamentInvitationDTO>> respondToInvitation(
            @PathVariable Long id,
            @RequestParam String action) {
        try {
            User currentUser = userService.getAuthenticatedUser();
            TournamentInvitationDTO result = invitationService.respondToInvitation(id, currentUser.getId(), action);

            RestResponse<TournamentInvitationDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Invitation response recorded successfully");
            response.setData(result);

            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            RestResponse<TournamentInvitationDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.BAD_REQUEST.value());
            response.setMessage(e.getMessage());

            return ResponseEntity.badRequest().body(response);
        } catch (Exception e) {
            RestResponse<TournamentInvitationDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error responding to invitation: " + e.getMessage());

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/create")
    public ResponseEntity<RestResponse<TournamentInvitationDTO>> createInvitation(
            @RequestParam Long teamId,
            @RequestParam Long userId,
            @RequestParam Long tournamentId) {
        try {
            TournamentInvitationDTO invitation = invitationService.createInvitation(teamId, userId, tournamentId);

            RestResponse<TournamentInvitationDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.CREATED.value());
            response.setMessage("Tournament invitation created successfully");
            response.setData(invitation);

            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (RuntimeException e) {
            RestResponse<TournamentInvitationDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.BAD_REQUEST.value());
            response.setMessage(e.getMessage());

            return ResponseEntity.badRequest().body(response);
        } catch (Exception e) {
            RestResponse<TournamentInvitationDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error creating invitation: " + e.getMessage());

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/cancel/{teamId}/{tournamentid}")
    public ResponseEntity<RestResponse<Void>> cancelInvitation(@PathVariable Long teamId, @PathVariable Long tournamentid) {
        try {
            var invitations = invitationService.getInvitationsByTeamAndTournamentAndStatus(teamId, tournamentid,
                    TournamentInvitation.InvitationStatus.PENDING);
            for (var invitation : invitations) {
                invitationService.cancelInvitation(invitation.getId());
            }
            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Tournament invitation cancelled successfully");

            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.BAD_REQUEST.value());
            response.setMessage(e.getMessage());

            return ResponseEntity.badRequest().body(response);
        } catch (Exception e) {
            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error cancelling invitation: " + e.getMessage());

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }
}
