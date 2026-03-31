package com.g96.base.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.g96.base.dto.TeamInviteDTO;
import com.g96.base.model.TeamInvite;

@Mapper(componentModel = "spring")
public interface TeamInviteMapper {
    @Mapping(target = "id", source = "id")
    @Mapping(target = "teamId", source = "team.id")
    @Mapping(target = "tournamentId", source = "tournament.id")
    @Mapping(target = "email", source = "email")
    TeamInviteDTO toDTO(TeamInvite teamInvite);
}