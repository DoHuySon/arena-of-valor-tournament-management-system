package com.g96.base.controller;

import com.g96.base.dto.UpdateRecruitmentStatusRequest;
import com.g96.base.exception.ForbiddenException;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.RestResponse;
import com.g96.base.model.Team;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentTeamRecruiting;
import com.g96.base.model.User;
import com.g96.base.repository.TeamRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentTeamRecruitingRepository;
import com.g96.base.service.IUserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

@RestController
@RequestMapping("/api/tournament-team-recruiting")
public class TournamentTeamRecruitingController {

        private final TournamentTeamRecruitingRepository recruitingRepository;
        private final TeamRepository teamRepository;
        private final TournamentRepository tournamentRepository;
        private final IUserService userService;

        public TournamentTeamRecruitingController(
                        TournamentTeamRecruitingRepository recruitingRepository,
                        TeamRepository teamRepository,
                        TournamentRepository tournamentRepository,
                        IUserService userService) {
                this.recruitingRepository = recruitingRepository;
                this.teamRepository = teamRepository;
                this.tournamentRepository = tournamentRepository;
                this.userService = userService;
        }

        /**
         * Toggle trạng thái "Đang tuyển thành viên"
         */
        @PreAuthorize("hasAuthority('PLAYER')")
        @PutMapping("/{tournamentId}/teams/{teamId}/recruiting-status")
        public ResponseEntity<RestResponse<Map<String, Boolean>>> toggleRecruitingStatus(
                        @PathVariable Long tournamentId,
                        @PathVariable Long teamId,
                        @RequestBody UpdateRecruitmentStatusRequest request) {

                User currentUser = userService.getAuthenticatedUser();

                Tournament tournament = tournamentRepository.findById(tournamentId)
                                .orElseThrow(() -> new NotFoundException("Tournament not found"));

                Team team = teamRepository.findById(teamId)
                                .orElseThrow(() -> new NotFoundException("Team not found"));

                // Verify captain
                if (!Objects.equals(team.getCreatedBy().getId(), currentUser.getId())) {
                        throw new ForbiddenException("Only team captain can change recruiting status");
                }

                // Find or create recruiting record
                TournamentTeamRecruiting recruiting = recruitingRepository
                                .findByTournamentAndTeam(tournament, team)
                                .orElse(TournamentTeamRecruiting.builder()
                                                .tournament(tournament)
                                                .team(team)
                                                .build());

                recruiting.setIsRecruiting(request.isRecruiting());
                if (request.getPositionsNeeded() != null) {
                        recruiting.setPositionsNeeded(request.getPositionsNeeded());
                }
                if (request.getDescription() != null) {
                        recruiting.setDescription(request.getDescription());
                }
                recruiting.setUpdatedAt(LocalDateTime.now());

                recruitingRepository.save(recruiting);

                return ResponseEntity.ok(RestResponse.<Map<String, Boolean>>builder()
                                .code(200)
                                .message(request.isRecruiting() ? "Đã bật tuyển thành viên" : "Đã tắt tuyển thành viên")
                                .data(Map.of("isRecruiting", request.isRecruiting()))
                                .build());
        }

        /**
         * Get recruiting status (yêu cầu authentication)
         */
        @PreAuthorize("hasAuthority('PLAYER')")
        @GetMapping("/{tournamentId}/teams/{teamId}/recruiting-status")
        public ResponseEntity<RestResponse<Map<String, Boolean>>> getRecruitingStatus(
                        @PathVariable Long tournamentId,
                        @PathVariable Long teamId) {

                try {
                        Optional<TournamentTeamRecruiting> recruiting = recruitingRepository
                                        .findByTournamentIdAndTeamId(tournamentId, teamId);

                        boolean isRecruiting = recruiting.map(TournamentTeamRecruiting::getIsRecruiting)
                                        .orElse(false);

                        return ResponseEntity.ok(RestResponse.<Map<String, Boolean>>builder()
                                        .code(200)
                                        .message("Get recruiting status successfully")
                                        .data(Map.of("isRecruiting", isRecruiting))
                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.ok(RestResponse.<Map<String, Boolean>>builder()
                                        .code(200)
                                        .message("Default recruiting status")
                                        .data(Map.of("isRecruiting", false))
                                        .build());
                }
        }
}
