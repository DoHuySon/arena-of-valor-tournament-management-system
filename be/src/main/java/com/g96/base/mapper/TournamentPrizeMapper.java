package com.g96.base.mapper;

import org.springframework.stereotype.Component;

import com.g96.base.dto.TournamentPrizeDTO;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentPrize;

@Component
public class TournamentPrizeMapper {

    public TournamentPrizeDTO toDTO(TournamentPrize entity) {
        if (entity == null) return null;

        TournamentPrizeDTO dto = new TournamentPrizeDTO();
        dto.setId(entity.getId());
        dto.setRank(entity.getRank());
        dto.setPrizeName(entity.getPrizeName());
        dto.setAmount(entity.getAmount());
        dto.setDescription(entity.getDescription());
        dto.setTournamentId(entity.getTournament().getId());
        return dto;
    }

    public TournamentPrize toEntity(TournamentPrizeDTO dto, Tournament tournament) {
        if (dto == null) return null;

        TournamentPrize entity = new TournamentPrize();
        // Don't set id - let JPA generate new ones
        entity.setRank(dto.getRank());
        entity.setPrizeName(dto.getPrizeName());
        entity.setAmount(dto.getAmount());
        entity.setDescription(dto.getDescription());
        entity.setTournament(tournament);
        return entity;
    }
}