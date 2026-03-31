package com.g96.base.controller;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.InteractionHistoryDTO;
import com.g96.base.dto.JoinRequestDTO;
import com.g96.base.dto.RegistrationInfoResponse;
import com.g96.base.dto.RespondToRequestDTO;
import com.g96.base.dto.TeamEligibilityReviewDTO;
import com.g96.base.dto.UpdateRecruitmentStatusRequest;
import com.g96.base.dto.UpdateRegistrationTeamInfoRequest;
import com.g96.base.enums.TeamMemberRole;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.RestResponse;
import com.g96.base.model.TeamMember;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentWaitingList;
import com.g96.base.model.User;
import com.g96.base.repository.TeamMemberRepository;
import com.g96.base.repository.TournamentWaitingListRepository;
import com.g96.base.service.ITournamentRegistrationService;
import com.g96.base.service.IUserService;
import com.g96.base.service.Impl.EligibilityService;
import com.g96.base.service.Impl.TeamInteractionService;
import com.g96.base.service.Impl.TeamService;
import com.g96.base.service.Impl.TournamentWaitingListService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/tournament-registrations")
public class TournamentRegistrationController {

    private final ITournamentRegistrationService registrationService;
    private final IUserService userService;
    private final TeamInteractionService interactionService;
    private final TeamService teamService;
    private final EligibilityService eligibilityService;
    private final TeamMemberRepository teamMemberRepository;
    private final TournamentWaitingListRepository tournamentWaitingListRepository;
    private final TournamentWaitingListService tournamentWaitingListService;

    public TournamentRegistrationController(
            ITournamentRegistrationService registrationService,
            IUserService userService,
            TeamInteractionService interactionService,
            TeamService teamService,
            EligibilityService eligibilityService,
            TeamMemberRepository teamMemberRepository,
            TournamentWaitingListRepository tournamentWaitingListRepository,
            TournamentWaitingListService tournamentWaitingListService) {
        this.registrationService = registrationService;
        this.userService = userService;
        this.interactionService = interactionService;
        this.teamService = teamService;
        this.eligibilityService = eligibilityService;
        this.teamMemberRepository = teamMemberRepository;
        this.tournamentWaitingListRepository = tournamentWaitingListRepository;
        this.tournamentWaitingListService = tournamentWaitingListService;
    }

    @PutMapping("/{registrationId}/recruitment")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<String>> toggleRecruitmentStatus(
            @PathVariable Long registrationId,
            @RequestBody UpdateRecruitmentStatusRequest request) {
        User currentUser = userService.getAuthenticatedUser();
        registrationService.updateRecruitmentStatus(registrationId, request.isRecruiting(), currentUser);

        String status = request.isRecruiting() ? "RECRUITING" : "PENDING";
        String message = request.isRecruiting() ? "Recruitment is now open" : "Recruitment is now closed";
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), message, status));
    }

    @GetMapping("/requests/{teamId}")
    public ResponseEntity<RestResponse<List<JoinRequestDTO>>> getJoinRequests(@PathVariable Long teamId) {
        User currentUser = userService.getAuthenticatedUser();
        List<JoinRequestDTO> requests = interactionService.getPendingRequests(teamId, currentUser);
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Pending join requests fetched", requests));
    }

    @PostMapping("/requests/{requestId}/respond")
    public ResponseEntity<RestResponse<Void>> respondToRequest(
            @PathVariable Long requestId,
            @Valid @RequestBody RespondToRequestDTO dto) {
        User currentUser = userService.getAuthenticatedUser();
        interactionService.respondToRequest(requestId, dto.getAction(), currentUser);
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Response submitted successfully", null));
    }

    @GetMapping("/history/{teamId}")
    public ResponseEntity<RestResponse<List<InteractionHistoryDTO>>> getInteractionHistory(
            @PathVariable Long teamId,
            @RequestParam Long tournamentId) {
        User currentUser = userService.getAuthenticatedUser();
        List<InteractionHistoryDTO> history = interactionService.getInteractionHistory(teamId, tournamentId,
                currentUser);
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Interaction history fetched", history));
    }

    /**
     * API cho nút "Mời vào đội" trong modal quản lý.
     * Mời một người chơi vào team trong ngữ cảnh một giải đấu.
     */
    @PostMapping("/teams/{teamId}/tournaments/{tournamentId}/invites")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<Void>> inviteMemberToTournament(
            @PathVariable Long teamId,
            @PathVariable Long tournamentId,
            @RequestBody java.util.Map<String, Long> request) {

        User currentUser = userService.getAuthenticatedUser();
        Long targetUserId = request.get("targetUserId");

        if (targetUserId == null) {
            return ResponseEntity.badRequest()
                    .body(new RestResponse<>(HttpStatus.BAD_REQUEST.value(), "targetUserId is required", null));
        }

        teamService.inviteMemberToTournament(teamId, tournamentId, targetUserId, currentUser);

        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Invitation sent successfully", null));
    }

    @GetMapping("/get-registration-info")
    public ResponseEntity<RestResponse<RegistrationInfoResponse>> getRegistrationInfo(@RequestParam Long userId,
            @RequestParam Long tournamentId) {
        Optional<TournamentRegistration> registration = registrationService
                .getRegistrationByUserIdAndTournamentId(userId, tournamentId);

        RegistrationInfoResponse data;
        if (registration.isPresent()) {
            TournamentRegistration reg = registration.get();
            Long teamId = reg.getTeam() != null ? reg.getTeam().getId() : null;

            // Lấy leaderId từ TeamMember
            Long leaderId = null;
            if (teamId != null) {
                Optional<TeamMember> leaderMember = teamMemberRepository
                        .findByTeamIdAndRole(teamId, TeamMemberRole.LEADER);
                if (leaderMember.isPresent()) {
                    leaderId = leaderMember.get().getUser().getId();
                }
            }
            data = RegistrationInfoResponse.builder()
                    .registrationId(reg.getId())
                    .teamId(teamId)
                    .leaderId(leaderId)
                    .teamName(reg.getTeam() != null ? reg.getTeam().getName() : null)
                    .status(reg.getStatus().toString())
                    .build();
        } else {
            data = RegistrationInfoResponse.builder()
                    .registrationId(null)
                    .teamId(null)
                    .leaderId(null)
                    .build();
        }

        // Tạo RestResponse thủ công
        RestResponse<RegistrationInfoResponse> response = RestResponse.<RegistrationInfoResponse>builder()
                .code(200)
                .message("Success")
                .data(data)
                .build();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/check-team-eligibility")
    public ResponseEntity<RestResponse<TeamEligibilityReviewDTO>> checkTeamEligibility(
            @RequestParam Long teamId,
            @RequestParam Long tournamentId) {

        RestResponse<TeamEligibilityReviewDTO> response = new RestResponse<>();

        try {
            TeamEligibilityReviewDTO eligibilityReview = eligibilityService
                    .checkTeamEligibilityForTournament(teamId, tournamentId);

            response.setCode(HttpStatus.OK.value());
            response.setMessage("Team eligibility check completed");
            response.setData(eligibilityReview);

            return ResponseEntity.ok(response);

        } catch (NotFoundException e) {
            response.setCode(HttpStatus.NOT_FOUND.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);

        } catch (IllegalStateException e) {
            response.setCode(HttpStatus.BAD_REQUEST.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.badRequest().body(response);

        } catch (Exception e) {
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("An error occurred: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/cancel-registration")
    public ResponseEntity<RestResponse<Void>> cancelRegistration(@RequestParam Long tournamentId,
            @RequestParam Long userId) {

        Optional<TournamentWaitingList> waitingListEntry = null;
        waitingListEntry = tournamentWaitingListRepository
                .findByUserIdAndTournamentId(userId, tournamentId);
        if (waitingListEntry.isPresent()) {
            tournamentWaitingListService.leaveWaitingList(userId, tournamentId);
        } else {
            Long registrationId = registrationService.getRegistrationByUserIdAndTournamentId(userId, tournamentId)
                    .orElseThrow(() -> new NotFoundException("Registration not found for user and tournament"))
                    .getId();
            // Gọi cancelRegistration với isRefunded = false để update status ngay lập tức
            registrationService.cancelRegistration(registrationId, false);
        }
        return ResponseEntity
                .ok(new RestResponse<>(HttpStatus.OK.value(), "Registration cancelled successfully", null));
    }

    @PutMapping("/{registrationId}/team-info")
    public ResponseEntity<RestResponse<Void>> updateRegistrationTeamInfo(
            @PathVariable Long registrationId,
            @Valid @RequestBody UpdateRegistrationTeamInfoRequest dto) {

        User currentUser = userService.getAuthenticatedUser();
        registrationService.updateRegistrationTeamInfo(registrationId, dto, currentUser);

        return ResponseEntity.ok(new RestResponse<>(200, "Cập nhật thông tin đội thành công", null));
    }

    @GetMapping("/{registrationId}/check-name")
    public ResponseEntity<RestResponse<Boolean>> checkTeamNameAvailability(
            @PathVariable Long registrationId,
            @RequestParam String teamName) {

        boolean isAvailable = registrationService.isTeamNameAvailable(
                registrationId,
                teamName);

        RestResponse<Boolean> response = new RestResponse<>(
                200,
                isAvailable ? "Tên có thể sử dụng" : "Tên đã tồn tại",
                isAvailable);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/tournament/{tournamentId}/check-team-name")
    public ResponseEntity<RestResponse<Boolean>> checkTeamNameInTournament(
            @PathVariable Long tournamentId,
            @RequestParam String teamName) {

        boolean isAvailable = registrationService.isTeamNameAvailableInTournament(
                tournamentId,
                teamName);

        RestResponse<Boolean> response = new RestResponse<>(
                200,
                isAvailable ? "Tên có thể sử dụng" : "Tên đã được sử dụng trong giải đấu này",
                isAvailable);

        return ResponseEntity.ok(response);
    }

    @PutMapping("/{registrationId}/cancel")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RestResponse<Void>> cancelRegistrationWithoutRefund(
            @PathVariable Long registrationId) {

        RestResponse<Void> response = new RestResponse<>();

        try {
            // Gọi cancelRegistration với isRefunded = false (không refund)
            registrationService.cancelRegistration(registrationId, false);

            response.setCode(HttpStatus.OK.value());
            response.setMessage("Đã hủy đăng ký thành công");
            response.setData(null);

            return ResponseEntity.ok(response);

        } catch (NotFoundException e) {
            response.setCode(HttpStatus.NOT_FOUND.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Có lỗi xảy ra: " + e.getMessage());
            return ResponseEntity.ok(response);
        }
    }
}
