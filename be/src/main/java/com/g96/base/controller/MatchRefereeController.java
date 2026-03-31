package com.g96.base.controller;

import java.util.Collections;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.referee.MatchRefereeAssignmentsRequest;
import com.g96.base.dto.referee.MatchRefereeDTO;
import com.g96.base.dto.tournament.referee.TournamentRefereeDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.service.IMatchRefereeService;
import org.springframework.web.bind.annotation.PostMapping;

@RestController
@RequestMapping("/api/tournaments/referees")
public class MatchRefereeController {
    private final IMatchRefereeService matchRefereeService;

    public MatchRefereeController(IMatchRefereeService matchRefereeService) {
        this.matchRefereeService = matchRefereeService;
    }

    @GetMapping("/{tournamentId}")
    public ResponseEntity<RestResponse<List<TournamentRefereeDTO>>> getTournamentReferees(
            @PathVariable Long tournamentId) {
        try {
            List<TournamentRefereeDTO> referees = matchRefereeService.getTournamentReferees(tournamentId);
            return ResponseEntity.ok().body(RestResponse.<List<TournamentRefereeDTO>>builder()
                    .code(200)
                    .data(referees)
                    .message("Tournament referees retrieved successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(RestResponse.<List<TournamentRefereeDTO>>builder()
                    .code(400)
                    .message("Failed to get tournament referees: " + e.getMessage())
                    .data(null)
                    .build());
        }
    }

    @PutMapping("/{tournamentId}/match-referees")
    public ResponseEntity<RestResponse<MatchRefereeAssignmentsRequest>> updateMatchReferee(
            @PathVariable Long tournamentId,
            @RequestBody MatchRefereeAssignmentsRequest request) {
        try {
            List<MatchRefereeDTO> assignments = request != null && request.getAssignments() != null
                    ? request.getAssignments()
                    : Collections.emptyList();
            matchRefereeService.updateMatchReferees(tournamentId, assignments);
            return ResponseEntity.ok().body(RestResponse.<MatchRefereeAssignmentsRequest>builder()
                    .code(200)
                    .message("Match referees updated successfully")
                    .data(request)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(RestResponse.<MatchRefereeAssignmentsRequest>builder()
                    .code(400)
                    .message("Failed to update match referees: " + e.getMessage())
                    .data(null)
                    .build());
        }
    }

    @GetMapping("/{tournamentId}/match-referees")
    public ResponseEntity<RestResponse<List<MatchRefereeDTO>>> getMatchReferees(
            @PathVariable Long tournamentId) {
        try {
            List<MatchRefereeDTO> referees = matchRefereeService.getMatchReferees(tournamentId);
            return ResponseEntity.ok().body(RestResponse.<List<MatchRefereeDTO>>builder()
                    .code(200)
                    .data(referees)
                    .message("Match referees retrieved successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(RestResponse.<List<MatchRefereeDTO>>builder()
                    .code(400)
                    .message("Failed to get match referees: " + e.getMessage())
                    .data(null)
                    .build());
        }
    }

    @PostMapping("/{tournamentId}/match-referees/preview")
    public ResponseEntity<RestResponse<MatchRefereeAssignmentsRequest>> previewMatchReferees(
            @PathVariable Long tournamentId,
            @RequestBody MatchRefereeAssignmentsRequest request) {
        try {
            List<MatchRefereeDTO> referees = matchRefereeService.previewMatchReferees(tournamentId, request);
            MatchRefereeAssignmentsRequest response = new MatchRefereeAssignmentsRequest();
            response.setAssignments(referees);
            return ResponseEntity.ok().body(RestResponse.<MatchRefereeAssignmentsRequest>builder()
                    .code(200)
                    .data(response)
                    .message("Match referees previewed successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(RestResponse.<MatchRefereeAssignmentsRequest>builder()
                    .code(400)
                    .message("Failed to preview match referees: " + e.getMessage())
                    .data(null)
                    .build());
        }
    }
}
