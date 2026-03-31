package com.g96.base.controller;

import com.g96.base.dto.TournamentWishlistDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.service.ITournamentWishlistService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
@RequiredArgsConstructor
public class TournamentWishlistController {

    private final ITournamentWishlistService wishlistService;

    /**
     * POST /api/wishlist/toggle
     * Toggle favorite tournament
     * Body: { "userId": 1, "tournamentId": 2 }
     * Returns: { "favorited": true/false }
     */
    @PostMapping("/toggle")
    @PreAuthorize("hasAnyRole('ROLE_PLAYER', 'ROLE_TOURNAMENT_LEADER', 'ROLE_ADMIN')")
    public ResponseEntity<RestResponse<Boolean>> toggleFavorite(
            @RequestBody ToggleFavoriteRequest request) {
        try {
            boolean added = wishlistService.toggleFavorite(request.getUserId(), request.getTournamentId());

            RestResponse<Boolean> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage(added ? "Đã thêm vào danh sách quan tâm" : "Đã bỏ quan tâm");
            response.setData(added);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<Boolean> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Lỗi: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    /**
     * GET /api/wishlist/check?userId={userId}&tournamentId={tournamentId}
     * Kiểm tra user đã quan tâm giải đấu chưa
     */
    @GetMapping("/check")
    @PreAuthorize("hasAnyRole('ROLE_PLAYER', 'ROLE_TOURNAMENT_LEADER', 'ROLE_ADMIN')")
    public ResponseEntity<RestResponse<Boolean>> checkFavorite(
            @RequestParam Long userId,
            @RequestParam Long tournamentId) {
        try {
            boolean favorited = wishlistService.isFavorited(userId, tournamentId);

            RestResponse<Boolean> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Success");
            response.setData(favorited);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<Boolean> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Lỗi: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    /**
     * GET /api/wishlist/user/{userId}
     * Lấy danh sách giải đấu quan tâm của user
     */
    @GetMapping("/user/{userId}")
    @PreAuthorize("hasAnyRole('ROLE_PLAYER', 'ROLE_TOURNAMENT_LEADER', 'ROLE_ADMIN')")
    public ResponseEntity<RestResponse<List<TournamentWishlistDTO>>> getUserFavorites(
            @PathVariable Long userId) {
        try {
            List<TournamentWishlistDTO> favorites = wishlistService.getUserFavorites(userId);

            RestResponse<List<TournamentWishlistDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Lấy danh sách giải đấu quan tâm thành công");
            response.setData(favorites);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<TournamentWishlistDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Lỗi: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    /**
     * DELETE /api/wishlist
     * Xóa giải đấu khỏi danh sách quan tâm
     * Body: { "userId": 1, "tournamentId": 2 }
     */
    @DeleteMapping
    @PreAuthorize("hasAnyRole('ROLE_PLAYER', 'ROLE_TOURNAMENT_LEADER', 'ROLE_ADMIN')")
    public ResponseEntity<RestResponse<Void>> removeFavorite(
            @RequestBody RemoveFavoriteRequest request) {
        try {
            wishlistService.removeFavorite(request.getUserId(), request.getTournamentId());

            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Đã xóa khỏi danh sách quan tâm");

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Lỗi: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // Request DTOs
    @lombok.Data
    public static class ToggleFavoriteRequest {
        private Long userId;
        private Long tournamentId;
    }

    @lombok.Data
    public static class RemoveFavoriteRequest {
        private Long userId;
        private Long tournamentId;
    }
}
