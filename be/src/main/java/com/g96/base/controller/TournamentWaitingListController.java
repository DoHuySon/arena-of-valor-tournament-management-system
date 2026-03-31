package com.g96.base.controller;

import java.util.Arrays;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.JoinTeamRequestDTO;
import com.g96.base.dto.PagedResponseDTO;
import com.g96.base.dto.RecruitingTeamDTO;
import com.g96.base.dto.TournamentInviteDTO;
import com.g96.base.dto.UpdateWaitingProfileRequest;
import com.g96.base.dto.WaitingListDTO;
import com.g96.base.dto.WaitingListFilterDTO;
import com.g96.base.enums.InviteStatus;
import com.g96.base.enums.Position;
import com.g96.base.enums.RequestStatus;
import com.g96.base.model.RestResponse;
import com.g96.base.service.Impl.TournamentWaitingListService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/tournament-waiting-list")
@RequiredArgsConstructor
public class TournamentWaitingListController {

        private final TournamentWaitingListService waitingListService;

        // === 1. Toggle status ===
        @PostMapping("/toggle-status")
        public ResponseEntity<RestResponse<?>> toggleStatus(
                        @RequestParam Long userId,
                        @RequestParam Long tournamentId) {

                waitingListService.toggleStatus(userId, tournamentId);
                return ResponseEntity.ok(
                                RestResponse.builder()
                                                .code(HttpStatus.OK.value())
                                                .message("User status toggled successfully.")
                                                .build());
        }

        // === 2. Get info ===
        @GetMapping("/info")
        public ResponseEntity<RestResponse<?>> getInfo(
                        @RequestParam Long userId,
                        @RequestParam Long tournamentId) {

                return ResponseEntity.ok(
                                RestResponse.builder()
                                                .code(HttpStatus.OK.value())
                                                .message("Get info successfully.")
                                                .data(waitingListService.getInfo(userId, tournamentId))
                                                .build());
        }

        // === 3. Update profile ===
        @PutMapping("/update-profile")
        public ResponseEntity<RestResponse<?>> updateProfile(
                        @RequestParam Long userId,
                        @RequestParam Long tournamentId,
                        @RequestBody UpdateWaitingProfileRequest request) {

                waitingListService.updateProfile(userId, tournamentId, request);
                return ResponseEntity.ok(
                                RestResponse.builder()
                                                .code(HttpStatus.OK.value())
                                                .message("Profile updated successfully.")
                                                .build());
        }

        // === 4. Get paged waiting list ===
        @GetMapping("/{tournamentId}/list")
        public ResponseEntity<RestResponse<PagedResponseDTO<WaitingListDTO>>> getWaitingList(
                        @PathVariable Long tournamentId,
                        @RequestParam(required = false) String positions,
                        @RequestParam(required = false) String searchTerm,
                        Pageable pageable) {

                List<Position> positionList = null;
                if (positions != null && !positions.isBlank()) {
                        try {
                                positionList = Arrays.stream(positions.split(","))
                                                .map(String::trim)
                                                .map(String::toUpperCase)
                                                .map(Position::valueOf)
                                                .toList();
                        } catch (IllegalArgumentException e) {
                                return ResponseEntity.badRequest().body(
                                                new RestResponse<>(HttpStatus.BAD_REQUEST.value(),
                                                                "Invalid position value provided", null));
                        }
                }

                WaitingListFilterDTO filter = WaitingListFilterDTO.builder()
                                .positions(positionList)
                                .searchTerm(searchTerm)
                                .build();

                Page<WaitingListDTO> resultPage = waitingListService.getWaitingListByTournament(tournamentId, filter,
                                pageable);
                PagedResponseDTO<WaitingListDTO> pagedResponse = new PagedResponseDTO<>(resultPage);

                return ResponseEntity.ok(
                                new RestResponse<>(HttpStatus.OK.value(),
                                                "Waiting list retrieved successfully", pagedResponse));
        }

        // === 5. Get recruiting teams ===
        @GetMapping("/recruiting-teams")
        public ResponseEntity<RestResponse<List<RecruitingTeamDTO>>> getRecruitingTeams(
                        @RequestParam Long userId,
                        @RequestParam Long tournamentId) {

                List<RecruitingTeamDTO> recruitingTeams = waitingListService.getRecruitingTeams(userId, tournamentId);

                return ResponseEntity.ok(
                                RestResponse.<List<RecruitingTeamDTO>>builder()
                                                .code(HttpStatus.OK.value())
                                                .message("Recruiting teams retrieved successfully.")
                                                .data(recruitingTeams)
                                                .build());
        }

        // === 6. Send join request ===
        @PostMapping("/send-join-request")
        public ResponseEntity<RestResponse<?>> sendJoinRequest(
                        @RequestParam Long userId,
                        @RequestParam Long teamId,
                        @RequestParam Long tournamentId) {

                try {
                        waitingListService.sendJoinRequest(userId, teamId, tournamentId);
                        return ResponseEntity.ok(
                                        RestResponse.builder()
                                                        .code(HttpStatus.OK.value())
                                                        .message("Join request sent successfully.")
                                                        .build());
                } catch (RuntimeException e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.builder()
                                                        .code(HttpStatus.BAD_REQUEST.value())
                                                        .message(e.getMessage())
                                                        .build());
                }
        }

        // === 7. Get user's join requests ===
        @GetMapping("/my-join-requests")
        public ResponseEntity<RestResponse<List<JoinTeamRequestDTO>>> getMyJoinRequests(
                        @RequestParam Long userId,
                        @RequestParam Long tournamentId,
                        @RequestParam(required = false) String statuses) {

                List<RequestStatus> statusList = null;
                if (statuses != null && !statuses.isBlank()) {
                        try {
                                statusList = Arrays.stream(statuses.split(","))
                                                .map(String::trim)
                                                .map(String::toUpperCase)
                                                .map(RequestStatus::valueOf)
                                                .toList();
                        } catch (IllegalArgumentException e) {
                                return ResponseEntity.badRequest().body(
                                                new RestResponse<>(HttpStatus.BAD_REQUEST.value(),
                                                                "Invalid status value provided", null));
                        }
                }

                List<JoinTeamRequestDTO> requests = waitingListService.getUserJoinRequests(userId, tournamentId,
                                statusList);

                return ResponseEntity.ok(
                                RestResponse.<List<JoinTeamRequestDTO>>builder()
                                                .code(HttpStatus.OK.value())
                                                .message("Join requests retrieved successfully.")
                                                .data(requests)
                                                .build());
        }

        // === 7b. Get ALL user's join requests (NEW) ===
        @GetMapping("/user-join-requests")
        public ResponseEntity<RestResponse<List<JoinTeamRequestDTO>>> getAllUserJoinRequests(
                        @RequestParam Long userId) {

                List<JoinTeamRequestDTO> requests = waitingListService.getAllUserJoinRequests(userId);

                return ResponseEntity.ok(
                                RestResponse.<List<JoinTeamRequestDTO>>builder()
                                                .code(HttpStatus.OK.value())
                                                .message("All join requests retrieved successfully.")
                                                .data(requests)
                                                .build());
        }

        // === 8. Get tournament invites (lời mời cho user trong tournament cụ thể) ===
        @GetMapping("/tournament-invites")
        public ResponseEntity<RestResponse<List<TournamentInviteDTO>>> getTournamentInvites(
                        @RequestParam String userEmail,
                        @RequestParam Long tournamentId,
                        @RequestParam(required = false) String statuses) {

                List<InviteStatus> statusList = null;
                if (statuses != null && !statuses.isBlank()) {
                        try {
                                statusList = Arrays.stream(statuses.split(","))
                                                .map(String::trim)
                                                .filter(s -> !s.isEmpty()) // Filter out empty strings
                                                .map(String::toUpperCase)
                                                .map(InviteStatus::valueOf)
                                                .toList();

                                // If after filtering we have empty list, set to null
                                if (statusList.isEmpty()) {
                                        statusList = null;
                                }
                        } catch (IllegalArgumentException e) {
                                return ResponseEntity.badRequest().body(
                                                new RestResponse<>(HttpStatus.BAD_REQUEST.value(),
                                                                "Invalid status value: " + e.getMessage(), null));
                        }
                }

                List<TournamentInviteDTO> invites = waitingListService.getTournamentInvites(userEmail, tournamentId,
                                statusList);

                return ResponseEntity.ok(
                                RestResponse.<List<TournamentInviteDTO>>builder()
                                                .code(HttpStatus.OK.value())
                                                .message("Tournament invites retrieved successfully.")
                                                .data(invites)
                                                .build());
        }

        // === 9. Accept tournament invite ===
        @PostMapping("/tournament-invites/{inviteId}/accept")
        public ResponseEntity<RestResponse<?>> acceptTournamentInvite(
                        @PathVariable Long inviteId,
                        @RequestParam String userEmail) {

                try {
                        waitingListService.acceptTournamentInvite(inviteId, userEmail);
                        return ResponseEntity.ok(
                                        RestResponse.builder()
                                                        .code(HttpStatus.OK.value())
                                                        .message("Invite accepted successfully.")
                                                        .build());
                } catch (RuntimeException e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.builder()
                                                        .code(HttpStatus.BAD_REQUEST.value())
                                                        .message(e.getMessage())
                                                        .build());
                }
        }

        // === 10. Decline tournament invite ===
        @PostMapping("/tournament-invites/{inviteId}/decline")
        public ResponseEntity<RestResponse<?>> declineTournamentInvite(
                        @PathVariable Long inviteId,
                        @RequestParam String userEmail) {

                try {
                        waitingListService.declineTournamentInvite(inviteId, userEmail);
                        return ResponseEntity.ok(
                                        RestResponse.builder()
                                                        .code(HttpStatus.OK.value())
                                                        .message("Invite declined successfully.")
                                                        .build());
                } catch (RuntimeException e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.builder()
                                                        .code(HttpStatus.BAD_REQUEST.value())
                                                        .message(e.getMessage())
                                                        .build());
                }
        }

        // === 11. Force accept tournament invite (rời team cũ và join team mới) ===
        @PostMapping("/tournament-invites/{inviteId}/force-accept")
        public ResponseEntity<RestResponse<?>> forceAcceptTournamentInvite(
                        @PathVariable Long inviteId,
                        @RequestParam String userEmail) {

                try {
                        waitingListService.forceAcceptTournamentInvite(inviteId, userEmail);
                        return ResponseEntity.ok(
                                        RestResponse.builder()
                                                        .code(HttpStatus.OK.value())
                                                        .message("Successfully left old team and joined new team.")
                                                        .build());
                } catch (RuntimeException e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.builder()
                                                        .code(HttpStatus.BAD_REQUEST.value())
                                                        .message(e.getMessage())
                                                        .build());
                }
        }

        // === 12. Check if user is in waiting list ===
        @GetMapping("/is-in-waiting-list")
        public ResponseEntity<RestResponse<Boolean>> isUserInWaitingList(
                        @RequestParam Long userId,
                        @RequestParam Long tournamentId) {
                boolean result = waitingListService.isUserInWaitingList(userId, tournamentId);
                return ResponseEntity.ok(
                                RestResponse.<Boolean>builder()
                                                .code(HttpStatus.OK.value())
                                                .message("Check waiting list status successfully.")
                                                .data(result)
                                                .build());
        }

        // === 13. Cancel join request ===
        @PostMapping("/cancel-join-request/{requestId}")
        public ResponseEntity<RestResponse<?>> cancelJoinRequest(
                        @PathVariable Long requestId,
                        @RequestParam Long userId) {

                try {
                        waitingListService.cancelJoinRequest(requestId, userId);
                        return ResponseEntity.ok(
                                        RestResponse.builder()
                                                        .code(HttpStatus.OK.value())
                                                        .message("Join request cancelled successfully.")
                                                        .build());
                } catch (RuntimeException e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.builder()
                                                        .code(HttpStatus.BAD_REQUEST.value())
                                                        .message(e.getMessage())
                                                        .build());
                }
        }

        @PostMapping("/leave")
        public ResponseEntity<RestResponse<?>> leaveWaitingList(
                        @RequestParam Long userId,
                        @RequestParam Long tournamentId) {

                try {
                        waitingListService.leaveWaitingList(userId, tournamentId);
                        return ResponseEntity.ok(
                                        RestResponse.builder()
                                                        .code(HttpStatus.OK.value())
                                                        .message("Successfully left waiting list.")
                                                        .build());
                } catch (RuntimeException e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.builder()
                                                        .code(HttpStatus.BAD_REQUEST.value())
                                                        .message(e.getMessage())
                                                        .build());
                }
        }

}
