package com.g96.base.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.g96.base.dto.FeedbackStatisticsDTO;
import com.g96.base.dto.SubmitFeedbackRequest;
import com.g96.base.dto.TournamentFeedbackDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.model.User;
import com.g96.base.service.ITournamentFeedbackService;
import com.g96.base.service.IUserService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/tournament-feedback")
@Tag(name = "Tournament Feedback", description = "APIs for tournament feedback management")
public class TournamentFeedbackController {

    private final ITournamentFeedbackService feedbackService;
    private final IUserService userService;
    public TournamentFeedbackController(ITournamentFeedbackService feedbackService, IUserService userService) {
        this.feedbackService = feedbackService;
        this.userService = userService;
    }

    @PostMapping("/submit")
    @Operation(summary = "Submit tournament feedback")
    public ResponseEntity<RestResponse<TournamentFeedbackDTO>> submitFeedback(
            @Valid @RequestBody SubmitFeedbackRequest request,
                User user) {

        user = userService.getAuthenticatedUser();
        TournamentFeedbackDTO feedback = feedbackService.submitFeedback(request, user.getId());
        
        return ResponseEntity.ok(RestResponse.<TournamentFeedbackDTO>builder()
                .code(HttpStatus.OK.value())
                .message("Gửi phản hồi thành công. Cảm ơn bạn đã đóng góp ý kiến!")
                .data(feedback)
                .build());
    }

    @GetMapping("/check-submitted")
    @Operation(summary = "Check if user has submitted feedback for a tournament")
    public ResponseEntity<RestResponse<Boolean>> checkSubmitted(
            @RequestParam Long tournamentId,
            User user) {
        user = userService.getAuthenticatedUser();
        boolean hasSubmitted = feedbackService.hasUserSubmittedFeedback(user.getId(), tournamentId);
        
        return ResponseEntity.ok(RestResponse.<Boolean>builder()
                .code(HttpStatus.OK.value())
                .data(hasSubmitted)
                .build());
    }

    @GetMapping("/my-feedback")
    @Operation(summary = "Get current user's feedback for a tournament")
    public ResponseEntity<RestResponse<TournamentFeedbackDTO>> getMyFeedback(
            @RequestParam Long tournamentId,
            User user) {
        user = userService.getAuthenticatedUser();
        TournamentFeedbackDTO feedback = feedbackService.getUserFeedback(user.getId(), tournamentId);
        
        return ResponseEntity.ok(RestResponse.<TournamentFeedbackDTO>builder()
                .code(HttpStatus.OK.value())
                .data(feedback)
                .build());
    }

    @GetMapping("/tournament/{tournamentId}")
    @Operation(summary = "Get all feedbacks for a tournament (Admin only)")
    public ResponseEntity<RestResponse<List<TournamentFeedbackDTO>>> getTournamentFeedbacks(
            @PathVariable Long tournamentId) {
        
        List<TournamentFeedbackDTO> feedbacks = feedbackService.getTournamentFeedbacks(tournamentId);
        
        return ResponseEntity.ok(RestResponse.<List<TournamentFeedbackDTO>>builder()
                .code(HttpStatus.OK.value())
                .data(feedbacks)
                .build());
    }

    @GetMapping("/statistics/{tournamentId}")
    @Operation(summary = "Get feedback statistics for a tournament")
    public ResponseEntity<RestResponse<FeedbackStatisticsDTO>> getFeedbackStatistics(
            @PathVariable Long tournamentId) {
        
        FeedbackStatisticsDTO statistics = feedbackService.getFeedbackStatistics(tournamentId);
        
        return ResponseEntity.ok(RestResponse.<FeedbackStatisticsDTO>builder()
                .code(HttpStatus.OK.value())
                .data(statistics)
                .build());
    }

    @PostMapping("/send-invitations/{tournamentId}")
    @Operation(summary = "Send feedback invitations to all tournament participants (Admin only)")
    public ResponseEntity<RestResponse<String>> sendFeedbackInvitations(
            @PathVariable Long tournamentId) {
        
        feedbackService.sendFeedbackInvitations(tournamentId);
        
        return ResponseEntity.ok(RestResponse.<String>builder()
                .message("Đã gửi lời mời đánh giá đến tất cả người tham gia")
                .data("Success")
                .build());
    }

    @GetMapping("/by-token")
    @Operation(summary = "Get feedback by token (for email link access)")
    public ResponseEntity<RestResponse<TournamentFeedbackDTO>> getFeedbackByToken(
            @RequestParam String token) {
        
        TournamentFeedbackDTO feedback = feedbackService.getFeedbackByToken(token);
        
        return ResponseEntity.ok(RestResponse.<TournamentFeedbackDTO>builder()
                .code(HttpStatus.OK.value())
                .data(feedback)
                .build());
    }
}
