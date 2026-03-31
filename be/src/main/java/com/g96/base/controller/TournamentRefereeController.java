package com.g96.base.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.tournament.referee.AddTournamentRefereeRequest;
import com.g96.base.dto.tournament.referee.TournamentRefereeDTO;
import com.g96.base.dto.tournament.referee.RefereeAssignedMatchDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.model.User;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.ITournamentRefereeService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/tournaments")
@RequiredArgsConstructor
public class TournamentRefereeController {

    private final ITournamentRefereeService tournamentRefereeService;
    private final UserRepository userRepository;

    @PreAuthorize("isAuthenticated()")
    @GetMapping("/{tournamentId}/referees")
    public ResponseEntity<RestResponse<List<TournamentRefereeDTO>>> getTournamentReferees(
            @PathVariable Long tournamentId,
            Authentication authentication) {
        
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();
        
        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            return ResponseEntity.status(401)
                    .body(RestResponse.<List<TournamentRefereeDTO>>builder()
                            .code(401)
                            .message("User not found")
                            .build());
        }

        List<TournamentRefereeDTO> referees = tournamentRefereeService.getTournamentReferees(tournamentId, user.getId(), user.getRole().getName());
        
        return ResponseEntity.ok(RestResponse.<List<TournamentRefereeDTO>>builder()
                .code(200)
                .message("Get tournament referees successfully")
                .data(referees)
                .build());
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{tournamentId}/referees")
    public ResponseEntity<RestResponse<TournamentRefereeDTO>> addTournamentReferee(
            @PathVariable Long tournamentId,
            @RequestBody AddTournamentRefereeRequest request,
            Authentication authentication) {
        
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();
        
        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            return ResponseEntity.status(401)
                    .body(RestResponse.<TournamentRefereeDTO>builder()
                            .code(401)
                            .message("User not found")
                            .build());
        }

        try {
            TournamentRefereeDTO referee = tournamentRefereeService.addTournamentReferee(
                    tournamentId, 
                    request.getEmail(), 
                    user.getId(),
                    user.getRole().getName()
            );
            
            return ResponseEntity.ok(RestResponse.<TournamentRefereeDTO>builder()
                    .code(200)
                    .message("Referee added successfully. Verification email has been sent.")
                    .data(referee)
                    .build());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(RestResponse.<TournamentRefereeDTO>builder()
                            .code(400)
                            .message(e.getMessage())
                            .build());
        }
    }

    @PreAuthorize("isAuthenticated()")
    @GetMapping("/{tournamentId}/referees/{refereeId}/active-matches")
    public ResponseEntity<RestResponse<List<RefereeAssignedMatchDTO>>> getActiveMatchesByReferee(
            @PathVariable Long tournamentId,
            @PathVariable Long refereeId,
            Authentication authentication) {
        
        try {
            List<RefereeAssignedMatchDTO> activeMatches = tournamentRefereeService.getActiveMatchesByReferee(refereeId);
            
            return ResponseEntity.ok(RestResponse.<List<RefereeAssignedMatchDTO>>builder()
                    .code(200)
                    .message("Get active matches successfully")
                    .data(activeMatches)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(RestResponse.<List<RefereeAssignedMatchDTO>>builder()
                            .code(400)
                            .message(e.getMessage())
                            .build());
        }
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{tournamentId}/referees/{refereeId}/remove")
    public ResponseEntity<RestResponse<String>> removeRefereeFromTournament(
            @PathVariable Long tournamentId,
            @PathVariable Long refereeId,
            Authentication authentication) {
        
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();
        
        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            return ResponseEntity.status(401)
                    .body(RestResponse.<String>builder()
                            .code(401)
                            .message("User not found")
                            .build());
        }

        try {
            tournamentRefereeService.removeRefereeFromTournament(tournamentId, refereeId, user.getId(), user.getRole().getName());
            
            return ResponseEntity.ok(RestResponse.<String>builder()
                    .code(200)
                    .message("Referee removed successfully. All active matches have been unassigned.")
                    .data("Success")
                    .build());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(RestResponse.<String>builder()
                            .code(400)
                            .message(e.getMessage())
                            .build());
        }
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{tournamentId}/referees/{refereeId}/reactivate")
    public ResponseEntity<RestResponse<String>> reactivateReferee(
            @PathVariable Long tournamentId,
            @PathVariable Long refereeId,
            Authentication authentication) {
        
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();
        
        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            return ResponseEntity.status(401)
                    .body(RestResponse.<String>builder()
                            .code(401)
                            .message("User not found")
                            .build());
        }

        try {
            tournamentRefereeService.reactivateReferee(tournamentId, refereeId, user.getId(), user.getRole().getName());
            
            return ResponseEntity.ok(RestResponse.<String>builder()
                    .code(200)
                    .message("Referee reactivated successfully")
                    .data("Success")
                    .build());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(RestResponse.<String>builder()
                            .code(400)
                            .message(e.getMessage())
                            .build());
        }
    }
}

