package com.g96.base.controller;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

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

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;

import com.g96.base.dto.GlobalMatchResultDTO;
import com.g96.base.dto.MatchAuditLogDTO;
import com.g96.base.dto.match.EditMatchResultPayload;
import com.g96.base.dto.match.MatchDetailDTO;
import com.g96.base.dto.match.MatchUpdateRequest;
import com.g96.base.enums.MatchStatus;
import com.g96.base.model.RestResponse;
import com.g96.base.model.User;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IMatchAuditLogService;
import com.g96.base.service.MatchDetailService;
import com.g96.base.service.MatchResultService;
import com.g96.base.service.Impl.ReportService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/matches")
@RequiredArgsConstructor
public class MatchController {

    private final MatchDetailService matchDetailService;
    private final MatchResultService matchResultService;
    private final IMatchAuditLogService matchAuditLogService;
    private final ReportService reportService;
    private final UserRepository userRepository;

    @GetMapping("/{matchId}")
    public ResponseEntity<RestResponse<MatchDetailDTO>> getMatchDetail(@PathVariable Long matchId) {
        try {
            MatchDetailDTO detail = matchDetailService.getMatchDetail(matchId);
            return ResponseEntity.ok(RestResponse.<MatchDetailDTO>builder()
                    .code(HttpStatus.OK.value())
                    .message("Match detail retrieved successfully")
                    .data(detail)
                    .build());
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(RestResponse.<MatchDetailDTO>builder()
                    .code(HttpStatus.BAD_REQUEST.value())
                    .message(ex.getMessage())
                    .build());
        }
    }

    @GetMapping("/global")
    public ResponseEntity<RestResponse<List<GlobalMatchResultDTO>>> getGlobalMatches(
            @RequestParam(required = false) String status) {
        try {
            List<MatchStatus> statuses = null;

            if (status != null && !status.trim().isEmpty()) {
                statuses = Arrays.stream(status.split(","))
                        .map(String::trim)
                        .map(s -> {
                            try {
                                return MatchStatus.valueOf(s);
                            } catch (IllegalArgumentException e) {
                                return null;
                            }
                        })
                        .filter(s -> s != null)
                        .collect(Collectors.toList());
            }

            List<GlobalMatchResultDTO> matches = matchResultService.getGlobalMatches(statuses);

            return ResponseEntity.ok(RestResponse.<List<GlobalMatchResultDTO>>builder()
                    .code(HttpStatus.OK.value())
                    .message("Global matches retrieved successfully")
                    .data(matches)
                    .build());
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(RestResponse.<List<GlobalMatchResultDTO>>builder()
                            .code(HttpStatus.INTERNAL_SERVER_ERROR.value())
                            .message("Failed to retrieve global matches: " + ex.getMessage())
                            .build());
        }
    }

    @PutMapping("/{matchId}")
    public ResponseEntity<RestResponse<MatchDetailDTO>> updateMatchDetail(
            @PathVariable Long matchId,
            @RequestBody MatchUpdateRequest request) {
        try {
            MatchDetailDTO updated = matchDetailService.updateMatch(matchId, request);
            return ResponseEntity.ok(RestResponse.<MatchDetailDTO>builder()
                    .code(HttpStatus.OK.value())
                    .message("Match updated successfully")
                    .data(updated)
                    .build());
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(RestResponse.<MatchDetailDTO>builder()
                    .code(HttpStatus.BAD_REQUEST.value())
                    .message(ex.getMessage())
                    .build());
        }
    }

    @PutMapping("/{matchId}/edit-result")
    public ResponseEntity<RestResponse<MatchDetailDTO>> editMatchResult(
            @PathVariable Long matchId,
            @RequestBody EditMatchResultPayload payload) {
        try {
            MatchDetailDTO updated = matchDetailService.editMatchResult(matchId, payload);
            return ResponseEntity.ok(RestResponse.<MatchDetailDTO>builder()
                    .code(HttpStatus.OK.value())
                    .message("Match result edited successfully")
                    .data(updated)
                    .build());
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(RestResponse.<MatchDetailDTO>builder()
                    .code(HttpStatus.BAD_REQUEST.value())
                    .message(ex.getMessage())
                    .build());
        }
    }

    @GetMapping("/{matchId}/audit-logs")
    public ResponseEntity<RestResponse<List<MatchAuditLogDTO>>> getMatchAuditLogs(@PathVariable Long matchId) {
        try {
            List<MatchAuditLogDTO> logs = matchAuditLogService.getLogsByMatchId(matchId);
            return ResponseEntity.ok(RestResponse.<List<MatchAuditLogDTO>>builder()
                    .code(HttpStatus.OK.value())
                    .message("Audit logs retrieved successfully")
                    .data(logs)
                    .build());
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(RestResponse.<List<MatchAuditLogDTO>>builder()
                    .code(HttpStatus.BAD_REQUEST.value())
                    .message(ex.getMessage())
                    .build());
        }
    }

    @GetMapping("/{matchId}/reports")
    public ResponseEntity<RestResponse<List<com.g96.base.dto.match.MatchReportDTO>>> getMatchReports(
            @PathVariable Long matchId) {
        try {
            List<com.g96.base.model.Report> reports = reportService.getMatchReports(matchId);
            List<com.g96.base.dto.match.MatchReportDTO> reportDTOs = reports.stream()
                    .map(report -> com.g96.base.dto.match.MatchReportDTO.builder()
                            .id(report.getId())
                            .reason(report.getReason())
                            .evidenceUrl(report.getEvidenceUrl())
                            .registrationId(report.getTournamentRegistration() != null
                                    ? report.getTournamentRegistration().getId()
                                    : null)
                            .createdDate(report.getCreatedDate())
                            .isRead(report.getIsRead() != null ? report.getIsRead() : false)
                            .build())
                    .collect(Collectors.toList());

            return ResponseEntity.ok(RestResponse.<List<com.g96.base.dto.match.MatchReportDTO>>builder()
                    .code(HttpStatus.OK.value())
                    .message("Match reports retrieved successfully")
                    .data(reportDTOs)
                    .build());
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(RestResponse.<List<com.g96.base.dto.match.MatchReportDTO>>builder()
                            .code(HttpStatus.BAD_REQUEST.value())
                            .message(ex.getMessage())
                            .build());
        }
    }

    @PostMapping("/{matchId}/reports/mark-all-read")
    public ResponseEntity<RestResponse<MarkAllReportsReadResponse>> markAllReportsAsRead(
            @PathVariable Long matchId,
            Authentication authentication) {
        try {
            // Get authenticated user
            Jwt jwt = (Jwt) authentication.getPrincipal();
            String userEmail = jwt.getSubject();
            User user = userRepository.findByEmail(userEmail);

            if (user == null) {
                throw new RuntimeException("User not found");
            }

            if (user.getRole() == null || !"TOURNAMENT_LEADER".equals(user.getRole().getName())) {
                throw new RuntimeException("Only Tournament Leaders can mark reports as read");
            }

            int markedCount = reportService.markAllReportsAsReadByMatchId(matchId, user.getId());
            MarkAllReportsReadResponse response = new MarkAllReportsReadResponse(true, markedCount);

            return ResponseEntity.ok(RestResponse.<MarkAllReportsReadResponse>builder()
                    .code(HttpStatus.OK.value())
                    .message("All reports marked as read successfully")
                    .data(response)
                    .build());
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(RestResponse.<MarkAllReportsReadResponse>builder()
                    .code(HttpStatus.BAD_REQUEST.value())
                    .message(ex.getMessage())
                    .build());
        }
    }

    private static class MarkAllReportsReadResponse {
        private boolean success;
        private int markedCount;

        public MarkAllReportsReadResponse(boolean success, int markedCount) {
            this.success = success;
            this.markedCount = markedCount;
        }

        public boolean isSuccess() {
            return success;
        }

        public void setSuccess(boolean success) {
            this.success = success;
        }

        public int getMarkedCount() {
            return markedCount;
        }

        public void setMarkedCount(int markedCount) {
            this.markedCount = markedCount;
        }
    }

}
