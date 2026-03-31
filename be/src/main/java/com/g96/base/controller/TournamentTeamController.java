package com.g96.base.controller;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.TournamentRegistrationDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.service.ITournamentRegistrationService;

@RestController
@RequestMapping("/api/tournament-teams")
public class TournamentTeamController {

    @Autowired
    private ITournamentRegistrationService tournamentRegistrationService;

    @GetMapping("/tournament/{tournamentId}")
    public ResponseEntity<RestResponse<List<TournamentRegistrationDTO>>> getTeamsByTournament(@PathVariable Long tournamentId) {
        try {
            List<TournamentRegistration> registrations = tournamentRegistrationService.getRegistrationsByTournament(tournamentId);
            List<TournamentRegistrationDTO> dtos = registrations.stream()
                .map(TournamentRegistrationDTO::fromEntity)
                .collect(Collectors.toList());
            
            RestResponse<List<TournamentRegistrationDTO>> response = RestResponse.<List<TournamentRegistrationDTO>>builder()
                .code(HttpStatus.OK.value())
                .message("Get teams successfully")
                .data(dtos)
                .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<TournamentRegistrationDTO>> response = RestResponse.<List<TournamentRegistrationDTO>>builder()
                .code(HttpStatus.INTERNAL_SERVER_ERROR.value())
                .message("Error getting teams: " + e.getMessage())
                .build();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // @PutMapping("/{registrationId}/cancel")
    // public ResponseEntity<RestResponse<TournamentRegistrationDTO>> cancelRegistration(
    //         @PathVariable Long registrationId, 
    //         @RequestParam Boolean isRefunded) {
    //     try {
    //         TournamentRegistration registration = tournamentRegistrationService.cancelRegistration(registrationId, isRefunded);
    //         TournamentRegistrationDTO dto = TournamentRegistrationDTO.fromEntity(registration);
            
    //         RestResponse<TournamentRegistrationDTO> response = RestResponse.<TournamentRegistrationDTO>builder()
    //             .code(HttpStatus.OK.value())
    //             .message("Registration cancelled successfully")
    //             .data(dto)
    //             .build();
    //         return ResponseEntity.ok(response);
    //     } catch (Exception e) {
    //         RestResponse<TournamentRegistrationDTO> response = RestResponse.<TournamentRegistrationDTO>builder()
    //             .code(HttpStatus.INTERNAL_SERVER_ERROR.value())
    //             .message("Error cancelling registration: " + e.getMessage())
    //             .build();
    //         return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
    //     }
    // }
}

