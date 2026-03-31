package com.g96.base.mapper;

import org.springframework.stereotype.Component;
import com.g96.base.dto.TournamentTimelineDTO;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentTimeline;

@Component
public class TournamentTimelineMapper {

    public TournamentTimelineDTO toDTO(TournamentTimeline entity) {
        if (entity == null) return null;

        TournamentTimelineDTO dto = new TournamentTimelineDTO();
        dto.setId(entity.getId());
        dto.setTitle(entity.getTitle());
        dto.setStartDate(entity.getStartDate());
        dto.setEndDate(entity.getEndDate());
        dto.setTournamentId(entity.getTournament().getId());
        return dto;
    }

    public TournamentTimeline toEntity(TournamentTimelineDTO dto, Tournament tournament) {
        if (dto == null) return null;

        TournamentTimeline entity = new TournamentTimeline();
        // Don't set id - let JPA generate new ones
        entity.setTitle(dto.getTitle());
        entity.setStartDate(dto.getStartDate());
        entity.setEndDate(dto.getEndDate());
        entity.setTournament(tournament);
        return entity;
    }
}
