package com.g96.base.controller;

import com.g96.base.dto.publicbracket.BracketPublishStatusDTO;
import com.g96.base.dto.publicbracket.PublicBracketTreeDTO;
import com.g96.base.dto.publicbracket.PublicBracketTreeNodeDTO;
import com.g96.base.dto.publicbracket.PublicScheduleDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.service.IPublicBracketService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/public/tournaments")
@RequiredArgsConstructor
public class PublicBracketController {

    private final IPublicBracketService publicBracketService;

    /**
     * GET /api/public/tournaments/{tournamentId}/bracket/status
     * Lấy trạng thái publish của bracket và schedule, kèm thông tin metadata cơ bản của giải đấu
     * PUBLIC - Không cần authentication
     */
    @GetMapping("/{tournamentId}/bracket/status")
    public ResponseEntity<RestResponse<BracketPublishStatusDTO>> getBracketPublishStatus(
            @PathVariable Long tournamentId) {
        try {
            BracketPublishStatusDTO status = publicBracketService.getBracketPublishStatus(tournamentId);

            RestResponse<BracketPublishStatusDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get bracket publish status successfully");
            response.setData(status);

            return ResponseEntity.ok(response);
        } catch (com.g96.base.exception.NotFoundException e) {
            RestResponse<BracketPublishStatusDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.NOT_FOUND.value());
            response.setMessage("Tournament not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } catch (Exception e) {
            RestResponse<BracketPublishStatusDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting bracket publish status: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    /**
     * GET /api/public/tournaments/{tournamentId}/bracket/tree
     * Lấy cây nhánh đấu (bracket tree) của giải đấu đã publish
     * Chỉ gọi API này nếu isBracketPublished = true
     * PUBLIC - Không cần authentication
     */
    @GetMapping("/{tournamentId}/bracket/tree")
    public ResponseEntity<RestResponse<PublicBracketTreeDTO>> getBracketTree(
            @PathVariable Long tournamentId) {
        try {
            PublicBracketTreeDTO tree = publicBracketService.getBracketTree(tournamentId);

            RestResponse<PublicBracketTreeDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get bracket tree successfully");
            response.setData(tree);

            return ResponseEntity.ok(response);
        } catch (com.g96.base.exception.NotFoundException e) {
            RestResponse<PublicBracketTreeDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.NOT_FOUND.value());
            response.setMessage("Tournament not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } catch (IllegalStateException e) {
            RestResponse<PublicBracketTreeDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.FORBIDDEN.value());
            response.setMessage("Bracket is not published yet");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
        } catch (Exception e) {
            RestResponse<PublicBracketTreeDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting bracket tree: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    /**
     * GET /api/public/tournaments/{tournamentId}/bracket/schedules
     * Lấy lịch thi đấu của tất cả các match trong bracket đã publish
     * Chỉ gọi API này nếu isSchedulePublished = true
     * PUBLIC - Không cần authentication
     */
    @GetMapping("/{tournamentId}/bracket/schedules")
    public ResponseEntity<RestResponse<List<PublicScheduleDTO>>> getSchedules(
            @PathVariable Long tournamentId) {
        try {
            List<PublicScheduleDTO> schedules = publicBracketService.getSchedules(tournamentId);

            RestResponse<List<PublicScheduleDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get schedules successfully");
            response.setData(schedules);

            return ResponseEntity.ok(response);
        } catch (com.g96.base.exception.NotFoundException e) {
            RestResponse<List<PublicScheduleDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.NOT_FOUND.value());
            response.setMessage("Tournament not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } catch (IllegalStateException e) {
            RestResponse<List<PublicScheduleDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.FORBIDDEN.value());
            response.setMessage("Schedule is not published yet");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
        } catch (Exception e) {
            RestResponse<List<PublicScheduleDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting schedules: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    /**
     * GET /api/public/tournaments/{tournamentId}/matches/{matchId}
     * Lấy thông tin chi tiết của một match cụ thể
     * PUBLIC - Không cần authentication
     */
    @GetMapping("/{tournamentId}/matches/{matchId}")
    public ResponseEntity<RestResponse<PublicBracketTreeNodeDTO>> getMatchDetails(
            @PathVariable Long tournamentId,
            @PathVariable Long matchId) {
        try {
            PublicBracketTreeNodeDTO matchDetails = publicBracketService.getMatchDetails(tournamentId, matchId);

            RestResponse<PublicBracketTreeNodeDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get match details successfully");
            response.setData(matchDetails);

            return ResponseEntity.ok(response);
        } catch (com.g96.base.exception.NotFoundException e) {
            RestResponse<PublicBracketTreeNodeDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.NOT_FOUND.value());
            response.setMessage("Tournament or match not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } catch (IllegalArgumentException e) {
            RestResponse<PublicBracketTreeNodeDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.BAD_REQUEST.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        } catch (Exception e) {
            RestResponse<PublicBracketTreeNodeDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting match details: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }
}

