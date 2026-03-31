package com.g96.base.repository;

import com.g96.base.model.TournamentWishlist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TournamentWishlistRepository extends JpaRepository<TournamentWishlist, Long> {
    
    /**
     * Tìm wishlist entry theo userId và tournamentId
     */
    Optional<TournamentWishlist> findByUserIdAndTournamentId(Long userId, Long tournamentId);
    
    /**
     * Lấy tất cả giải đấu quan tâm của user
     */
    List<TournamentWishlist> findByUserId(Long userId);
    
    /**
     * Kiểm tra user đã quan tâm giải đấu chưa
     */
    boolean existsByUserIdAndTournamentId(Long userId, Long tournamentId);
    
    /**
     * Xóa wishlist entry theo userId và tournamentId
     */
    void deleteByUserIdAndTournamentId(Long userId, Long tournamentId);
    
    /**
     * Lấy danh sách tournaments mà user quan tâm với thông tin đầy đủ
     */
    @Query("SELECT w FROM TournamentWishlist w " +
           "JOIN FETCH w.tournament t " +
           "LEFT JOIN FETCH t.season " +
           "WHERE w.user.id = :userId " +
           "ORDER BY w.id DESC")
    List<TournamentWishlist> findByUserIdWithTournament(@Param("userId") Long userId);
}
