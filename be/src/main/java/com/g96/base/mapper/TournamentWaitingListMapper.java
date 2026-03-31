package com.g96.base.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.g96.base.dto.TournamentWaitingListDTO;
import com.g96.base.model.TournamentWaitingList;

@Mapper(componentModel = "spring")
public interface TournamentWaitingListMapper {

    @Mapping(target = "userId", source = "user.id")
    @Mapping(target = "tournamentId", source = "tournament.id")
    TournamentWaitingListDTO toDTO(TournamentWaitingList tournamentWaitingList);
}
