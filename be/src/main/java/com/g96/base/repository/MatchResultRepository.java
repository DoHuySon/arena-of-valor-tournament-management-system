package com.g96.base.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.g96.base.model.MatchResult;

@Repository
public interface MatchResultRepository extends JpaRepository<MatchResult, Long> {
    
    /**
     * Tìm kết quả theo match ID (deprecated - dùng findAllByMatch_IdOrderByGameNumberAsc)
     */
    @Deprecated
    Optional<MatchResult> findByMatch_Id(Long matchId);
    
    /**
     * Tìm tất cả kết quả của 1 match, sắp xếp theo gameNumber
     */
    List<MatchResult> findAllByMatch_IdOrderByGameNumberAsc(Long matchId);
    
    /**
     * Đếm số trận đã có kết quả
     */
    long countByMatch_Id(Long matchId);
    
    /**
     * Kiểm tra xem match đã có kết quả chưa
     */
    boolean existsByMatch_Id(Long matchId);
    
    /**
     * Xóa kết quả theo match ID
     */
    void deleteByMatch_Id(Long matchId);
}
