package com.g96.base.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.g96.base.dto.MyTeamMemberDTO;
import com.g96.base.dto.TeamDTO;
import com.g96.base.dto.TeamDetailDTO;
import com.g96.base.model.Team;
import com.g96.base.model.TeamMember;

@Mapper(componentModel = "spring")
public interface TeamMapper {
    @Mapping(target = "id", source = "id")
    TeamDTO toDTO(Team team);

    @Mapping(target = "id", source = "id")
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "maxMember", constant = "7")
    Team toEntity(TeamDTO teamDTO);

    @Mapping(source = "user.id", target = "id")
    @Mapping(source = "user.name", target = "name")
    @Mapping(source = "user.avatarUrl", target = "avatar")
    @Mapping(source = "role", target = "role")
    @Mapping(source = "user.email", target = "email")
    MyTeamMemberDTO toMyTeamMemberDTO(TeamMember teamMember);

    @Mapping(source = "members", target = "members")
    TeamDetailDTO toTeamDetailDTO(Team team, List<TeamMember> members);
}
