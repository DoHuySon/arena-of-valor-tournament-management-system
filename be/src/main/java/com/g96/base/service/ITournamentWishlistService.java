package com.g96.base.service;

import com.g96.base.dto.TournamentWishlistDTO;

import java.util.List;

public interface ITournamentWishlistService {
    
    /**
     * Toggle favorite tournament (add if not exists, remove if exists)
     * @return true nếu đã thêm, false nếu đã xóa
     */
    boolean toggleFavorite(Long userId, Long tournamentId);
    
    /**
     * Kiểm tra user đã quan tâm giải đấu chưa
     */
    boolean isFavorited(Long userId, Long tournamentId);
    
    /**
     * Lấy danh sách giải đấu quan tâm của user
     */
    List<TournamentWishlistDTO> getUserFavorites(Long userId);
    
    /**
     * Xóa giải đấu khỏi danh sách quan tâm
     */
    void removeFavorite(Long userId, Long tournamentId);
}
