package com.g96.base.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateTeamRolesDTO {

    @NotEmpty(message = "Members list cannot be empty")
    @Valid
    private List<MemberRoleDTO> members;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MemberRoleDTO {
        @NotNull(message = "Member ID cannot be null")
        private Long id;

        @NotNull(message = "Role cannot be null")
        private String role; // "official" hoặc "reserve"
    }
}