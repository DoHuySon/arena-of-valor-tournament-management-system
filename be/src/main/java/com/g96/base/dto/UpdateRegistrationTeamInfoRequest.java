package com.g96.base.dto;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateRegistrationTeamInfoRequest {
    @Size(max = 50, message = "Tên đội không được vượt quá 50 ký tự")
    private String teamName;
    private String teamLogoUrl;
}
