package com.g96.base.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.g96.base.dto.FinalizeRosterRequest;
import com.g96.base.dto.TournamentRosterDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.exception.NotFoundException;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.service.Impl.TournamentRosterService;

import jakarta.persistence.LockTimeoutException;

@RestController
@RequestMapping("/api/tournament-roster")
public class TournamentRosterController {

    private final TournamentRosterService tournamentRosterService;
    private final TournamentRosterRepository tournamentRosterRepository;

    public TournamentRosterController(TournamentRosterService tournamentRosterService,
                                     TournamentRosterRepository tournamentRosterRepository) {
        this.tournamentRosterService = tournamentRosterService;
        this.tournamentRosterRepository = tournamentRosterRepository;
    }

    /**
     * Lấy danh sách roster của một registration
     * 
     * @param registrationId ID của tournament registration
     * @return List roster members
     */
    @GetMapping("/registration/{registrationId}")
    public ResponseEntity<RestResponse<List<TournamentRosterDTO>>> getRosterByRegistration(
            @PathVariable Long registrationId) {
        try {
            System.out.println("🔍 TournamentRosterController - Getting roster for registrationId: " + registrationId);
            
            List<TournamentRosterDTO> rosters = tournamentRosterRepository
                    .findByTournamentRegistrationId(registrationId)
                    .stream()
                    .map(TournamentRosterDTO::fromEntity)
                    .toList();

            System.out.println("✅ Found " + rosters.size() + " roster members");
            rosters.forEach(r -> System.out.println("  - " + r.getUserName() + " (" + r.getPosition() + ")"));

            RestResponse<List<TournamentRosterDTO>> response = new RestResponse<>(
                    HttpStatus.OK.value(),
                    "Lấy danh sách roster thành công",
                    rosters);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            System.err.println("❌ Error getting roster: " + e.getMessage());
            e.printStackTrace();
            RestResponse<List<TournamentRosterDTO>> errorResponse = new RestResponse<>(
                    HttpStatus.INTERNAL_SERVER_ERROR.value(),
                    "Lỗi khi lấy roster: " + e.getMessage(),
                    null);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }

    @PostMapping("/finalize-free")
    public ResponseEntity<RestResponse<String>> finalizeFreeTournament(
            @RequestBody FinalizeRosterRequest request) {

        RestResponse<String> response = new RestResponse<>();

        try {
            System.out.println("=== Controller received request ===");
            System.out.println("Tournament ID: " + request.getTournamentId());
            System.out.println("Team ID: " + request.getTeamId());

            // Gọi service - sẽ throw exception nếu có lỗi
            tournamentRosterService.finalizeFreeTournament(request.getTournamentId(), request.getTeamId());

            // Success case
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Đăng ký thành công!");
            response.setData("SUCCESS");
            
            System.out.println("=== Controller returning success response ===");
            return ResponseEntity.ok(response);

        } catch (NotFoundException e) {
            System.err.println("NotFoundException: " + e.getMessage());
            response.setCode(HttpStatus.NOT_FOUND.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);

        } catch (IllegalArgumentException e) {
            // Phí > 0, yêu cầu thanh toán
            System.err.println("IllegalArgumentException: " + e.getMessage());
            response.setCode(HttpStatus.BAD_REQUEST.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.badRequest().body(response);

        } catch (IllegalStateException e) {
            // Business validation error: không đủ điều kiện, slot đầy, đã confirmed, etc.
            System.err.println("IllegalStateException: " + e.getMessage());
            response.setCode(HttpStatus.BAD_REQUEST.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.badRequest().body(response);

        } catch (LockTimeoutException e) {
            // Không thể lock resource
            System.err.println("LockTimeoutException: " + e.getMessage());
            response.setCode(HttpStatus.CONFLICT.value());
            response.setMessage("Không thể lock tài nguyên, vui lòng thử lại sau 60 giây.");
            return ResponseEntity.status(HttpStatus.CONFLICT).body(response);

        } catch (Exception e) {
            // Unexpected error
            System.err.println("Unexpected error in finalizeFreeTournament controller:");
            e.printStackTrace();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Lỗi hệ thống: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }
}