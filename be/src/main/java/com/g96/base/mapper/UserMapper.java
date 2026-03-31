package com.g96.base.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.g96.base.dto.UserDTO;
import com.g96.base.model.User;

@Mapper(componentModel = "spring")
public interface UserMapper {

    @Mapping(target = "role", source = "role.name")
    UserDTO toDTO(User user);

}
