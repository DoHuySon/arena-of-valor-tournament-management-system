package com.g96.base.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.match.MatchDetailDTO;
import com.g96.base.dto.match.MatchUpdateRequest;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Match;
import com.g96.base.model.RestResponse;
import com.g96.base.model.User;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.TournamentRefereeRepository;
import com.g96.base.service.IUserService;
import com.g96.base.service.MatchDetailService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/tournaments/{tournamentId}/matches")
@RequiredArgsConstructor
public class TournamentMatchController {

    private final MatchDetailService matchDetailService;
    private final MatchRepository matchRepository;
    private final TournamentRefereeRepository tournamentRefereeRepository;
    private final IUserService userService;

    /**
     * API cho referee cập nhật kết quả / trạng thái trận đấu trong một tournament.
     *
     * PATCH /api/tournaments/{tournamentId}/matches/{matchId}
     * Body: { scoreA?, scoreB?, state?, winnerId?, finishType?, schedule?,
     * tournamentRefereeId? }
     */
    @PatchMapping("/{matchId}")
    public ResponseEntity<RestResponse<MatchDetailDTO>> updateMatchAsReferee(
            @PathVariable Long tournamentId,
            @PathVariable Long matchId,
            @RequestBody MatchUpdateRequest request) {
        try {
            User currentUser = userService.getAuthenticatedUser();

            // Chỉ cho phép REFEREE
            if (currentUser.getRole() == null || !"REFEREE".equals(currentUser.getRole().getName())) {
                throw new AccessDeniedException("Only referees can update match results");
            }

            // Kiểm tra referee có thuộc tournament này không
            boolean isRefereeOfTournament = tournamentRefereeRepository
                    .existsByTournamentIdAndUserId(tournamentId, currentUser.getId());
            if (!isRefereeOfTournament) {
                throw new AccessDeniedException("Referee is not assigned to this tournament");
            }

            // Kiểm tra match thuộc về tournament này
            Match match = matchRepository.findById(matchId)
                    .orElseThrow(() -> new NotFoundException("Match not found with id " + matchId));

            Long matchTournamentId = match.getBracketRound()
                    .getBracket()
                    .getTournament()
                    .getId();

            if (!matchTournamentId.equals(tournamentId)) {
                throw new IllegalArgumentException("Match does not belong to the specified tournament");
            }

            // Ủy quyền cho MatchDetailService xử lý cập nhật + propagate winner + WS
            MatchDetailDTO updated = matchDetailService.updateMatch(matchId, request);

            return ResponseEntity.ok(RestResponse.<MatchDetailDTO>builder()
                    .code(HttpStatus.OK.value())
                    .message("Match updated successfully")
                    .data(updated)
                    .build());
        } catch (AccessDeniedException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(RestResponse.<MatchDetailDTO>builder()
                    .code(HttpStatus.FORBIDDEN.value())
                    .message(ex.getMessage())
                    .build());
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(RestResponse.<MatchDetailDTO>builder()
                    .code(HttpStatus.BAD_REQUEST.value())
                    .message(ex.getMessage())
                    .build());
        }
    }
}
