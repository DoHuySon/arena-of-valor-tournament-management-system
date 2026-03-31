package com.g96.base.controller;

import com.g96.base.dto.DiscoverLocationDTO;
import com.g96.base.dto.RecommendedTournamentDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.service.IDiscoverService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/discover")
@RequiredArgsConstructor
public class DiscoverController {

    private final IDiscoverService discoverService;

    /**
     * GET /api/discover/locations
     * Lấy danh sách địa điểm tổ chức giải đấu (chỉ UPCOMING, REGISTRATION_OPEN)
     * PUBLIC - Không cần authentication
     */
    @GetMapping("/locations")
    public ResponseEntity<RestResponse<List<DiscoverLocationDTO>>> getDiscoverLocations() {
        try {
            List<DiscoverLocationDTO> locations = discoverService.getDiscoverLocations();

            RestResponse<List<DiscoverLocationDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get discover locations successfully");
            response.setData(locations);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<DiscoverLocationDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting discover locations: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    /**
     * GET /api/discover/recommendations?userId={userId}&limit={limit}
     * Lấy danh sách giải đấu được gợi ý cho user
     * Nếu không có userId (chưa login), trả về popular tournaments
     * PUBLIC - Không cần authentication
     */
    @GetMapping("/recommendations")
    public ResponseEntity<RestResponse<List<RecommendedTournamentDTO>>> getRecommendations(
            @RequestParam(required = false) Long userId,
            @RequestParam(defaultValue = "12") int limit) {
        try {
            List<RecommendedTournamentDTO> recommendations;
            
            if (userId != null) {
                recommendations = discoverService.getRecommendationsForUser(userId, limit);
            } else {
                // Nếu chưa login, trả về popular tournaments (userId = null)
                recommendations = discoverService.getRecommendationsForUser(null, limit);
            }

            RestResponse<List<RecommendedTournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get recommendations successfully");
            response.setData(recommendations);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<RecommendedTournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting recommendations: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    /**
     * GET /api/discover/by-location?location={location}&limit={limit}
     * Lấy giải đấu theo địa điểm
     * PUBLIC - Không cần authentication
     */
    @GetMapping("/by-location")
    public ResponseEntity<RestResponse<List<RecommendedTournamentDTO>>> getTournamentsByLocation(
            @RequestParam String location,
            @RequestParam(defaultValue = "12") int limit) {
        try {
            List<RecommendedTournamentDTO> tournaments = 
                    discoverService.getTournamentsByLocation(location, limit);

            RestResponse<List<RecommendedTournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get tournaments by location successfully");
            response.setData(tournaments);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<RecommendedTournamentDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting tournaments by location: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }
}
