package com.g96.base.mapper;

import org.springframework.stereotype.Component;
import com.g96.base.dto.SeasonDTO;
import com.g96.base.model.Season;

@Component
public class SeasonMapper {
    public SeasonDTO toDTO(Season season) {
        if (season == null) {
            return null;
        }

        SeasonDTO dto = new SeasonDTO();
        dto.setId(season.getId());
        dto.setName(season.getName());
        dto.setStartDate(season.getStartDate().atStartOfDay());
        dto.setEndDate(season.getEndDate().atTime(23, 59, 59));
        
        // Đếm số lượng giải đấu trong mùa giải
        if (season.getTournaments() != null) {
            dto.setTournamentCount(season.getTournaments().size());
        } else {
            dto.setTournamentCount(0);
        }
        
        return dto;
    }

    public Season toEntity(SeasonDTO dto) {
        if (dto == null) {
            return null;
        }

        Season season = new Season();
        season.setId(dto.getId());
        season.setName(dto.getName());
        season.setStartDate(dto.getStartDate().toLocalDate());
        season.setEndDate(dto.getEndDate().toLocalDate());
        
        return season;
    }
}