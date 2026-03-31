package com.g96.base.controller;

import com.g96.base.dto.report.CreateReportRequest;
import com.g96.base.dto.report.ReportDTO;
import com.g96.base.dto.report.ReviewReportRequest;
import com.g96.base.model.User;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.Impl.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;
    private final UserRepository userRepository;

    /**
     * Referee creates a new report
     */
    @PostMapping
    public ResponseEntity<ReportDTO> createReport(
            @RequestParam("userId") Long userId,
            @RequestParam("tournamentRegistrationId") Long tournamentRegistrationId,
            @RequestParam(value = "matchId", required = false) Long matchId,
            @RequestParam("type") String type,
            @RequestParam("reason") String reason,
            @RequestParam(value = "evidenceFile", required = false) MultipartFile evidenceFile,
            Authentication authentication) {

        User referee = getUserFromAuth(authentication, "REFEREE");
        
        CreateReportRequest request = CreateReportRequest.builder()
                .userId(userId)
                .tournamentRegistrationId(tournamentRegistrationId)
                .matchId(matchId)
                .type(type)
                .reason(reason)
                .build();

        ReportDTO reportDTO = reportService.createReport(request, referee.getId(), evidenceFile);
        return ResponseEntity.ok(reportDTO);
    }

    /**
     * Referee creates a team report (reports all 5 members of a team for IN_MATCH violations)
     */
    @PostMapping("/team")
    public ResponseEntity<List<ReportDTO>> createTeamReport(
            @RequestParam("registrationId") Long registrationId,
            @RequestParam("matchId") Long matchId,
            @RequestParam("type") String type,
            @RequestParam("reason") String reason,
            @RequestParam(value = "evidenceFile", required = false) MultipartFile evidenceFile,
            Authentication authentication) {

        User referee = getUserFromAuth(authentication, "REFEREE");
        
        List<ReportDTO> reportDTOs = reportService.createTeamReport(
                registrationId, 
                matchId, 
                type, 
                reason, 
                referee.getId(), 
                evidenceFile
        );
        
        return ResponseEntity.ok(reportDTOs);
    }

    /**
     * Tournament Leader gets pending reports for their tournaments
     */
    @GetMapping("/tournament-leader/pending")
    public ResponseEntity<List<ReportDTO>> getPendingReportsForTournamentLeader(Authentication authentication) {
        User tournamentLeader = getUserFromAuth(authentication, "TOURNAMENT_LEADER");
        List<ReportDTO> reports = reportService.getPendingReportsForTournamentLeader(tournamentLeader.getId());
        return ResponseEntity.ok(reports);
    }

    /**
     * Tournament Leader gets reviewed reports
     */
    @GetMapping("/tournament-leader/reviewed")
    public ResponseEntity<List<ReportDTO>> getReviewedReportsForTournamentLeader(Authentication authentication) {
        User tournamentLeader = getUserFromAuth(authentication, "TOURNAMENT_LEADER");
        List<ReportDTO> reports = reportService.getReviewedReportsForTournamentLeader(tournamentLeader.getId());
        return ResponseEntity.ok(reports);
    }

    /**
     * Tournament Leader gets count of pending reports
     */
    @GetMapping("/tournament-leader/pending/count")
    public ResponseEntity<Long> countPendingReportsForTournamentLeader(Authentication authentication) {
        User tournamentLeader = getUserFromAuth(authentication, "TOURNAMENT_LEADER");
        Long count = reportService.countPendingReportsForTournamentLeader(tournamentLeader.getId());
        return ResponseEntity.ok(count);
    }

    /**
     * Tournament Leader gets banned players in their tournaments
     */
    @GetMapping("/tournament-leader/banned-players")
    public ResponseEntity<List<com.g96.base.dto.BanDTO>> getBannedPlayersByTournamentLeader(Authentication authentication) {
        User tournamentLeader = getUserFromAuth(authentication, "TOURNAMENT_LEADER");
        List<com.g96.base.dto.BanDTO> bannedPlayers = reportService.getBannedPlayersByTournamentLeader(tournamentLeader.getId());
        return ResponseEntity.ok(bannedPlayers);
    }

    /**
     * Tournament Leader approves a report (creates TOURNAMENT_LEADER scoped ban)
     */
    @PostMapping("/tournament-leader/{reportId}/approve")
    public ResponseEntity<ReportDTO> approveReportByTournamentLeader(
            @PathVariable Long reportId,
            @RequestBody ReviewReportRequest request,
            Authentication authentication) {

        User tournamentLeader = getUserFromAuth(authentication, "TOURNAMENT_LEADER");
        ReportDTO reportDTO = reportService.approveReportByTournamentLeader(reportId, tournamentLeader.getId(), request);
        return ResponseEntity.ok(reportDTO);
    }

    /**
     * Tournament Leader rejects a report
     */
    @PostMapping("/tournament-leader/{reportId}/reject")
    public ResponseEntity<ReportDTO> rejectReportByTournamentLeader(
            @PathVariable Long reportId,
            @RequestBody ReviewReportRequest request,
            Authentication authentication) {

        User tournamentLeader = getUserFromAuth(authentication, "TOURNAMENT_LEADER");
        ReportDTO reportDTO = reportService.rejectReportByTournamentLeader(reportId, tournamentLeader.getId(), request);
        return ResponseEntity.ok(reportDTO);
    }

    /**
     * Revoke a ban (Tournament Leader only)
     */
    @PostMapping("/tournament-leader/bans/{banId}/revoke")
    public ResponseEntity<Void> revokeBan(
            @PathVariable Long banId,
            Authentication authentication) {

        User tournamentLeader = getUserFromAuth(authentication, "TOURNAMENT_LEADER");
        reportService.revokeBan(banId, tournamentLeader.getId());
        return ResponseEntity.ok().build();
    }

    /**
     * Tournament Leader manually bans a user (without report)
     */
    @PostMapping("/tournament-leader/manual-ban")
    public ResponseEntity<com.g96.base.dto.BanDTO> manualBanUser(
            @RequestParam("userEmail") String userEmail,
            @RequestParam("reason") String reason,
            @RequestParam(value = "banDurationDays", required = false) Integer banDurationDays,
            @RequestParam(value = "evidenceFiles", required = false) MultipartFile[] evidenceFiles,
            Authentication authentication) {

        User tournamentLeader = getUserFromAuth(authentication, "TOURNAMENT_LEADER");
        
        com.g96.base.dto.report.ManualBanRequest request = com.g96.base.dto.report.ManualBanRequest.builder()
                .userEmail(userEmail)
                .reason(reason)
                .banDurationDays(banDurationDays)
                .build();

        com.g96.base.dto.BanDTO banDTO = reportService.manualBanUser(request, tournamentLeader.getId(), evidenceFiles);
        return ResponseEntity.ok(banDTO);
    }

    /**
     * Tournament Leader toggle report read status (mark as read/unread)
     */
    @PostMapping("/{reportId}/mark-read")
    public ResponseEntity<ReportDTO> toggleReportReadStatus(
            @PathVariable Long reportId,
            @RequestParam(value = "isRead", required = false) Boolean isRead,
            Authentication authentication) {

        User tournamentLeader = getUserFromAuth(authentication, "TOURNAMENT_LEADER");
        ReportDTO reportDTO = reportService.toggleReportReadStatus(reportId, tournamentLeader.getId(), isRead);
        return ResponseEntity.ok(reportDTO);
    }

    /**
     * Helper method to extract and validate user from authentication
     */
    private User getUserFromAuth(Authentication authentication, String requiredRole) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();
        
        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            throw new RuntimeException("User not found");
        }
        
        if (user.getRole() == null || !requiredRole.equals(user.getRole().getName())) {
            throw new RuntimeException("Access denied. Only " + requiredRole + " can access this resource.");
        }
        
        return user;
    }
}
