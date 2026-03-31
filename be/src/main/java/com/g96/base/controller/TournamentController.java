package com.g96.base.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.g96.base.dto.CancelTournamentRequest;
import com.g96.base.dto.ChampionDTO;
import com.g96.base.dto.EligibleRequest;
import com.g96.base.dto.MatchResultDTO;
import com.g96.base.dto.RegisterPersonalRequest;
import com.g96.base.dto.RegisterTeamRequest;
import com.g96.base.dto.TournamentActionAlertDTO;
import com.g96.base.dto.TournamentCreateDTO;
import com.g96.base.dto.TournamentDTO;
import com.g96.base.dto.TournamentParticipationDTO;
import com.g96.base.dto.TournamentPrizeResultDTO;
import com.g96.base.dto.UpdateTournamentStatusRequest;
import com.g96.base.enums.TournamentStatus;
import com.g96.base.mapper.TournamentMapper;
import com.g96.base.model.RestResponse;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.service.ITournamentService;
import com.g96.base.service.MatchResultService;
import com.g96.base.service.Impl.EligibilityService;
import com.g96.base.service.Impl.SlotReservationService;
import com.g96.base.service.Impl.TournamentRegistrationService;
import com.g96.base.service.Impl.TournamentService;

@RestController
@RequestMapping("/api/tournaments")
public class TournamentController {
    private final TournamentRegistrationService tournamentRegistrationService;
    private final ITournamentService tournamentService;
    private final EligibilityService eligibilityService;
    private final TournamentMapper tournamentMapper;
    private final SlotReservationService slotReservationService;
    private final MatchResultService matchResultService;

    public TournamentController(
            TournamentRegistrationService tournamentRegistrationService,
            TournamentService tournamentService,
            EligibilityService eligibilityService,
            TournamentMapper tournamentMapper,
            SlotReservationService slotReservationService,
            MatchResultService matchResultService) {
        this.tournamentRegistrationService = tournamentRegistrationService;
        this.tournamentService = tournamentService;
        this.eligibilityService = eligibilityService;
        this.tournamentMapper = tournamentMapper;
        this.slotReservationService = slotReservationService;
        this.matchResultService = matchResultService;
    }

    @GetMapping("/recent")
    public ResponseEntity<RestResponse<List<TournamentDTO>>> getRecentTournaments() {
        try {
            List<TournamentDTO> tournaments = tournamentService.getRecentTournaments();

            RestResponse<List<TournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get recent tournaments successfully");
            response.setData(tournaments);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<TournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting recent tournaments: " + e.getMessage());

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/upcoming")
    public ResponseEntity<RestResponse<List<TournamentDTO>>> getUpcomingTournaments() {
        try {
            List<TournamentDTO> tournaments = tournamentService.getUpcomingTournaments();

            RestResponse<List<TournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get upcoming tournaments successfully");
            response.setData(tournaments);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<TournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting upcoming tournaments: " + e.getMessage());

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/finished")
    public ResponseEntity<RestResponse<List<TournamentDTO>>> getFinishedTournaments() {
        try {
            List<TournamentDTO> tournaments = tournamentService.getFinishedTournaments();

            RestResponse<List<TournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get finished tournaments successfully");
            response.setData(tournaments);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<TournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting finished tournaments: " + e.getMessage());

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PreAuthorize("hasAnyAuthority('ADMIN', 'TOURNAMENT_LEADER')")
    @GetMapping("/all")
    public ResponseEntity<RestResponse<List<TournamentDTO>>> getAllTournaments() {
        try {
            List<TournamentDTO> tournaments = tournamentService.getAllTournaments();

            RestResponse<List<TournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get all tournaments successfully");
            response.setData(tournaments);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<TournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting all tournaments: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PreAuthorize("hasAnyAuthority('ADMIN', 'TOURNAMENT_LEADER')")
    @GetMapping("/action-alerts")
    public ResponseEntity<RestResponse<List<TournamentActionAlertDTO>>> getActionAlerts() {
        try {
            List<TournamentActionAlertDTO> alerts = tournamentService.getActionAlerts();

            RestResponse<List<TournamentActionAlertDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get action alerts successfully");
            response.setData(alerts);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<TournamentActionAlertDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting action alerts: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/banners")
    public ResponseEntity<RestResponse<List<String>>> getBanners() {
        try {
            List<String> banners = tournamentService.getBanners();

            RestResponse<List<String>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get banners successfully");
            response.setData(banners);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<String>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting banners: " + e.getMessage());

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PreAuthorize("hasAnyAuthority('ADMIN', 'TOURNAMENT_LEADER')")
    @GetMapping("/{id}")
    public ResponseEntity<RestResponse<TournamentDTO>> getTournamentById(@PathVariable Long id) {
        try {
            TournamentDTO tournament = tournamentService.getTournamentById(id);
            if (tournament == null) {
                RestResponse<TournamentDTO> response = new RestResponse<>();
                response.setCode(HttpStatus.NOT_FOUND.value());
                response.setMessage("Tournament not found");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }

            RestResponse<TournamentDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get tournament successfully");
            response.setData(tournament);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<TournamentDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting tournament: " + e.getMessage());

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/{id}/available-slots")
    public ResponseEntity<RestResponse<Map<String, Integer>>> getAvailableSlots(@PathVariable Long id) {
        try {
            int actualAvailable = slotReservationService.getActualAvailableSlots(id);

            Map<String, Integer> data = new HashMap<>();
            data.put("availableSlots", actualAvailable);

            RestResponse<Map<String, Integer>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get available slots successfully");
            response.setData(data);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<Map<String, Integer>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting available slots: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/{id}/champion")
    public ResponseEntity<RestResponse<ChampionDTO>> getTournamentChampion(@PathVariable Long id) {
        try {
            ChampionDTO champion = tournamentService.getTournamentChampion(id);

            RestResponse<ChampionDTO> response = new RestResponse<>();
            if (champion != null) {
                response.setCode(HttpStatus.OK.value());
                response.setMessage("Get tournament champion successfully");
                response.setData(champion);
                return ResponseEntity.ok(response);
            } else {
                response.setCode(HttpStatus.NOT_FOUND.value());
                response.setMessage("Champion not found or tournament not finished");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }
        } catch (Exception e) {
            RestResponse<ChampionDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting tournament champion: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PreAuthorize("hasAuthority('PLAYER')")
    @PostMapping("/register/personal")
    public ResponseEntity<RestResponse<?>> registerForPersonal(@RequestBody RegisterPersonalRequest request) {
        System.out.println(String.format("Registering for personal tournament: %s", request));
        tournamentRegistrationService.registerForPersonal(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new RestResponse<>(HttpStatus.CREATED.value(), "Registered successfully", null));

    }

    @PreAuthorize("hasAnyAuthority('TOURNAMENT_LEADER')")
    @PostMapping("/create")
    public ResponseEntity<Object> createTournament(@RequestBody TournamentCreateDTO dto) {
        try {
            Tournament createdTournament = tournamentService.createTournament(dto);
            return ResponseEntity.ok(createdTournament);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "code", 400,
                            "message", e.getMessage()
                    )
            );
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(
                    Map.of(
                            "code", 500,
                            "message", "Lỗi hệ thống. Vui lòng thử lại sau"
                    )
            );
        }
    }


    @PreAuthorize("hasAnyAuthority('ADMIN', 'TOURNAMENT_LEADER')")
    @PostMapping("/{id}/clone")
    public ResponseEntity<RestResponse<TournamentDTO>> cloneTournament(
            @PathVariable Long id,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam("tournament") String tournamentJson) {
        try {
            ObjectMapper mapper = new ObjectMapper();
            mapper.registerModule(new JavaTimeModule());
            TournamentDTO dto = mapper.readValue(tournamentJson, TournamentDTO.class);

            // Service xử lý clone toàn bộ tournament + 3 bảng con
            TournamentDTO clonedTournament = tournamentService.cloneTournament(id, dto, file);

            RestResponse<TournamentDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.CREATED.value());
            response.setMessage("Sao chép giải đấu thành công");
            response.setData(clonedTournament);

            return ResponseEntity.status(HttpStatus.CREATED).body(response);

        } catch (RuntimeException e) {
            RestResponse<TournamentDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.NOT_FOUND.value());
            response.setMessage("Không tìm thấy giải đấu: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);

        } catch (Exception e) {
            RestResponse<TournamentDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Có lỗi xảy ra khi sao chép giải đấu: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PreAuthorize("hasAnyAuthority('ADMIN', 'TOURNAMENT_LEADER')")
    @PutMapping("/{id}")
    public ResponseEntity<RestResponse<TournamentDTO>> updateTournament(
            @PathVariable Long id,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam("tournament") String tournamentJson) {
        try {
            System.out.println("Received tournament update request for ID: " + id);
            System.out.println("Tournament JSON: " + tournamentJson);

            ObjectMapper mapper = new ObjectMapper();
            mapper.registerModule(new JavaTimeModule());
            TournamentDTO dto = mapper.readValue(tournamentJson, TournamentDTO.class);

            System.out.println("Parsed DTO: " + dto);

            if (file != null && !file.isEmpty()) {
                if (file.getSize() > 5 * 1024 * 1024) {
                    return ResponseEntity.badRequest()
                            .body(new RestResponse<>(HttpStatus.BAD_REQUEST.value(), "File size should not exceed 5MB",
                                    null));
                }

                String contentType = file.getContentType();
                if (contentType == null || !contentType.startsWith("image/")) {
                    return ResponseEntity.badRequest()
                            .body(new RestResponse<>(HttpStatus.BAD_REQUEST.value(), "Only image files are allowed",
                                    null));
                }
            }

            Tournament updatedTournament = tournamentService.updateTournament(id, dto, file);
            TournamentDTO updatedDto = tournamentMapper.toDTO(updatedTournament);

            RestResponse<TournamentDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Tournament updated successfully");
            response.setData(updatedDto);

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(new RestResponse<>(HttpStatus.BAD_REQUEST.value(), e.getMessage(), null));

        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new RestResponse<>(HttpStatus.NOT_FOUND.value(), e.getMessage(), null));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new RestResponse<>(HttpStatus.INTERNAL_SERVER_ERROR.value(),
                            "Error updating tournament: " + e.getMessage(), null));
        }
    }

    @PreAuthorize("hasAnyAuthority('ADMIN', 'TOURNAMENT_LEADER')")
    @DeleteMapping("/{id}")
    public ResponseEntity<RestResponse<Void>> deleteTournament(@PathVariable Long id) {
        try {
            tournamentService.deleteTournament(id);

            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Tournament deleted successfully");

            return ResponseEntity.ok(response);

        } catch (IllegalStateException e) {
            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.BAD_REQUEST.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.badRequest().body(response);

        } catch (RuntimeException e) {
            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.NOT_FOUND.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);

        } catch (Exception e) {
            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error deleting tournament: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PreAuthorize("hasAuthority('PLAYER')")
    @PostMapping("/register/team")
    public ResponseEntity<RestResponse<?>> registerForTeam(@RequestBody RegisterTeamRequest request) {

        TournamentRegistration registration = tournamentRegistrationService.registerForTeam(request);

        // Return registration data with ID
        var responseData = new java.util.HashMap<String, Object>();
        responseData.put("id", registration.getId());
        responseData.put("registrationId", registration.getId());
        responseData.put("teamId", registration.getTeam().getId());
        responseData.put("teamName", registration.getTeamName());
        responseData.put("status", registration.getStatus().toString());
        responseData.put("registrationDate", registration.getRegistrationDate().toString());

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new RestResponse<>(HttpStatus.CREATED.value(), "Registered successfully", responseData));
    }

    @PreAuthorize("hasAuthority('PLAYER')")
    @PostMapping("/register/eligible")
    public ResponseEntity<RestResponse<?>> checkEligibility(@RequestBody EligibleRequest request) {
        var response = eligibilityService.checkUserEligibility(request.getUserId(),
                request.getTournamentId());
        return ResponseEntity.ok(new RestResponse<>(HttpStatus.OK.value(), "Eligibility checked", response));
    }

    @PreAuthorize("hasAnyAuthority('ADMIN', 'TOURNAMENT_LEADER')")
    @GetMapping("/{id}/prize-results")
    public ResponseEntity<RestResponse<List<TournamentPrizeResultDTO>>> getTournamentPrizeResults(
            @PathVariable Long id) {
        try {
            List<TournamentPrizeResultDTO> results = tournamentService.getTournamentPrizeResults(id);

            RestResponse<List<TournamentPrizeResultDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get tournament prize results successfully");
            response.setData(results);

            return ResponseEntity.ok(response);
        } catch (IllegalStateException e) {
            RestResponse<List<TournamentPrizeResultDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.BAD_REQUEST.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.badRequest().body(response);
        } catch (RuntimeException e) {
            RestResponse<List<TournamentPrizeResultDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.NOT_FOUND.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } catch (Exception e) {
            RestResponse<List<TournamentPrizeResultDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting tournament prize results: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PreAuthorize("hasAnyAuthority('ADMIN', 'TOURNAMENT_LEADER')")
    @GetMapping("/{tournamentId}/registration-status/{userId}")
    public ResponseEntity<RestResponse<?>> getRegistrationStatus(
            @PathVariable Long tournamentId,
            @PathVariable Long userId) {
        boolean isRegistered = tournamentRegistrationService.isUserRegistered(userId, tournamentId);
        Map<String, Boolean> response = new HashMap<>();
        response.put("isRegistered", isRegistered);

        return ResponseEntity.ok(new RestResponse<>(
                HttpStatus.OK.value(),
                "Registration status checked",
                response));
    }

    @PreAuthorize("hasAnyAuthority('ADMIN', 'TOURNAMENT_LEADER')")
    @PostMapping("/{id}/cancel")
    public ResponseEntity<RestResponse<Void>> cancelTournament(
            @PathVariable Long id,
            @RequestBody CancelTournamentRequest request) {
        try {
            tournamentService.cancelTournament(id, request.getReason());

            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Tournament cancelled successfully");

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.NOT_FOUND.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);

        } catch (Exception e) {
            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error cancelling tournament: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // Removed pending-approval endpoints as PENDING_APPROVAL status is no longer
    // used

    @PreAuthorize("hasAnyAuthority('ADMIN')")
    @PutMapping("/status/{tournamentId}")
    public ResponseEntity<TournamentDTO> updateStatusTournament(
            @PathVariable Long tournamentId,
            @RequestBody UpdateTournamentStatusRequest request) {
        TournamentDTO updated = tournamentService.updateStatus(tournamentId, request);
        return ResponseEntity.ok(updated);
    }

    @PreAuthorize("hasAnyAuthority('TOURNAMENT_LEADER')")
    @PatchMapping("/{tournamentId}/start")
    public ResponseEntity<RestResponse<TournamentDTO>> startTournament(@PathVariable Long tournamentId) {
        try {
            // Get current tournament status
            TournamentStatus currentStatus = tournamentService.getTournamentStatus(tournamentId);

            // Validate current status
            if (currentStatus != TournamentStatus.REGISTRATION_CLOSE) {
                RestResponse<TournamentDTO> response = new RestResponse<>();
                response.setCode(HttpStatus.BAD_REQUEST.value());
                response.setMessage(
                        "Giải đấu phải ở trạng thái Đóng đăng ký mới có thể bắt đầu thi đấu. Trạng thái hiện tại: "
                                + currentStatus.getDisplayName());
                return ResponseEntity.badRequest().body(response);
            }

            // Validate tournament has bracket and schedule
            Map<String, Object> validationResult = tournamentService.canStartTournament(tournamentId);
            boolean canStart = (boolean) validationResult.get("canStart");
            
            if (!canStart) {
                RestResponse<TournamentDTO> response = new RestResponse<>();
                response.setCode(HttpStatus.BAD_REQUEST.value());
                response.setMessage((String) validationResult.get("message"));
                return ResponseEntity.badRequest().body(response);
            }

            // Update status to ONGOING
            UpdateTournamentStatusRequest request = new UpdateTournamentStatusRequest();
            request.setStatus("ONGOING");
            TournamentDTO updated = tournamentService.updateStatus(tournamentId, request);

            RestResponse<TournamentDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Giải đấu đã bắt đầu thi đấu thành công");
            response.setData(updated);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<TournamentDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Có lỗi xảy ra khi bắt đầu giải đấu: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PatchMapping("/{tournamentId}/finish")
    public ResponseEntity<RestResponse<TournamentDTO>> finishTournament(@PathVariable Long tournamentId) {
        try {
            // Get current tournament status
            TournamentStatus currentStatus = tournamentService.getTournamentStatus(tournamentId);

            // Validate current status
            if (currentStatus != TournamentStatus.ONGOING) {
                RestResponse<TournamentDTO> response = new RestResponse<>();
                response.setCode(HttpStatus.BAD_REQUEST.value());
                response.setMessage(
                        "Giải đấu phải ở trạng thái Đang thi đấu mới có thể kết thúc. Trạng thái hiện tại: "
                                + currentStatus.getDisplayName());
                return ResponseEntity.badRequest().body(response);
            }

            // Check if all matches are finished
            Map<String, Object> finishCheck = tournamentService.canFinishTournament(tournamentId);
            boolean canFinish = (boolean) finishCheck.get("canFinish");
            
            if (!canFinish) {
                RestResponse<TournamentDTO> response = new RestResponse<>();
                response.setCode(HttpStatus.BAD_REQUEST.value());
                response.setMessage(
                        "Không thể kết thúc giải đấu. Còn " 
                                + finishCheck.get("totalMatches") + " trận chưa hoàn thành trong tổng số " 
                                + finishCheck.get("finishedMatches") + " trận.");
                return ResponseEntity.badRequest().body(response);
            }

            // Update status to FINISHED
            UpdateTournamentStatusRequest request = new UpdateTournamentStatusRequest();
            request.setStatus("FINISHED");
            TournamentDTO updated = tournamentService.updateStatus(tournamentId, request);

            RestResponse<TournamentDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Giải đấu đã kết thúc thành công");
            response.setData(updated);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<TournamentDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Có lỗi xảy ra khi kết thúc giải đấu: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/{tournamentId}/can-finish")
    public ResponseEntity<RestResponse<Map<String, Object>>> canFinishTournament(@PathVariable Long tournamentId) {
        try {
            Map<String, Object> result = tournamentService.canFinishTournament(tournamentId);

            RestResponse<Map<String, Object>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Kiểm tra thành công");
            response.setData(result);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<Map<String, Object>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Có lỗi xảy ra khi kiểm tra: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/{tournamentId}/can-start")
    public ResponseEntity<RestResponse<Map<String, Object>>> canStartTournament(@PathVariable Long tournamentId) {
        try {
            Map<String, Object> result = tournamentService.canStartTournament(tournamentId);

            RestResponse<Map<String, Object>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Kiểm tra thành công");
            response.setData(result);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<Map<String, Object>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Có lỗi xảy ra khi kiểm tra: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/{tournamentId}/status")
    public ResponseEntity<RestResponse<String>> getTournamentStatus(@PathVariable Long tournamentId) {
        try {
            String status = tournamentService.getTournamentStatus(tournamentId).toString();

            RestResponse<String> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get tournament status successfully");
            response.setData(status);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<String> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting tournament status: " + e.getMessage());

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/tournament-user/{userId}")
    public ResponseEntity<?> getListTournamentByUserId(@PathVariable Long userId) {
        try {
            if (userId <= 0) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "UserId không hợp lệ"));
            }
            List<TournamentDTO> list = tournamentService.getTournamentsByCreatedBy(userId);

            if (list.isEmpty()) {
                return ResponseEntity.ok(List.of());
            }

            return ResponseEntity.ok(list);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Lỗi hệ thống: " + e.getMessage()));
        }
    }

    @GetMapping("/participants/{userId}")
    public ResponseEntity<List<TournamentParticipationDTO>> getParticipatedTournaments(
            @PathVariable Long userId) {

        List<TournamentParticipationDTO> result = tournamentService.getTournamentsByParticipantId(userId);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{tournamentId}/matches")
    public ResponseEntity<RestResponse<List<MatchResultDTO>>> getTournamentMatches(
            @PathVariable Long tournamentId) {
        try {
            List<MatchResultDTO> matches = matchResultService.getTournamentMatches(tournamentId);

            RestResponse<List<MatchResultDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get tournament matches successfully");
            response.setData(matches);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<MatchResultDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting tournament matches: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // Get tournaments with most solo players
    @GetMapping("/with-most-solo-players")
    public ResponseEntity<RestResponse<List<com.g96.base.dto.TournamentWithSoloPlayersDTO>>> getTournamentsWithMostSoloPlayers(
            @RequestParam(defaultValue = "5") int limit) {
        try {
            List<com.g96.base.dto.TournamentWithSoloPlayersDTO> tournaments = tournamentService
                    .getTournamentsWithMostSoloPlayers(limit);

            RestResponse<List<com.g96.base.dto.TournamentWithSoloPlayersDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get tournaments with most solo players successfully");
            response.setData(tournaments);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<com.g96.base.dto.TournamentWithSoloPlayersDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting tournaments with most solo players: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/matches")
    public ResponseEntity<RestResponse<?>> getMethodName(@RequestParam Long tournamentId) {
        RestResponse<?> response = new RestResponse<>();

        return ResponseEntity.ok(response);
    }

    // Get recommended tournaments for team
    @GetMapping("/recommended")
    public ResponseEntity<RestResponse<List<com.g96.base.dto.TournamentRecommendationDTO>>> getRecommendedTournaments(
            @RequestParam Long teamId,
            @RequestParam(defaultValue = "3") int limit) {
        try {
            List<com.g96.base.dto.TournamentRecommendationDTO> recommendations = tournamentService
                    .getRecommendedTournaments(teamId, limit);

            RestResponse<List<com.g96.base.dto.TournamentRecommendationDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get recommended tournaments successfully");
            response.setData(recommendations);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<com.g96.base.dto.TournamentRecommendationDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting recommended tournaments: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

}
