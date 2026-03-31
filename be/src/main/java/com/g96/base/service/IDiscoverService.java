package com.g96.base.service;

import com.g96.base.dto.DiscoverLocationDTO;
import com.g96.base.dto.RecommendedTournamentDTO;

import java.util.List;

public interface IDiscoverService {
    /**
     * Lấy danh sách các địa điểm tổ chức giải đấu (UPCOMING, REGISTRATION_OPEN)
     */
    List<DiscoverLocationDTO> getDiscoverLocations();

    /**
     * Lấy danh sách giải đấu được gợi ý cho user
     * Dựa trên: gender, age, location từ profile và tournament rules
     */
    List<RecommendedTournamentDTO> getRecommendationsForUser(Long userId, int limit);

    /**
     * Lấy giải đấu theo địa điểm (chỉ UPCOMING, REGISTRATION_OPEN)
     */
    List<RecommendedTournamentDTO> getTournamentsByLocation(String location, int limit);
}
