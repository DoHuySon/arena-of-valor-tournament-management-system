package com.g96.base.mapper;

import org.springframework.stereotype.Component;
import com.g96.base.dto.TournamentRegulationDTO;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegulation;

@Component
public class TournamentRegulationMapper {

    public TournamentRegulationDTO toDTO(TournamentRegulation entity) {
        if (entity == null) return null;

        TournamentRegulationDTO dto = new TournamentRegulationDTO();
        dto.setId(entity.getId());
        dto.setRuleTitle(entity.getRuleTitle());
        dto.setRuleContent(entity.getRuleContent());
        dto.setTournamentId(entity.getTournament().getId());
        return dto;
    }

    public TournamentRegulation toEntity(TournamentRegulationDTO dto, Tournament tournament) {
        if (dto == null) return null;

        TournamentRegulation entity = new TournamentRegulation();
        // Don't set id - let JPA generate new ones
        entity.setRuleTitle(dto.getRuleTitle());
        entity.setRuleContent(dto.getRuleContent());
        entity.setTournament(tournament);
        return entity;
    }
}
