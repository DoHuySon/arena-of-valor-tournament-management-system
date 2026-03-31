package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegisterPersonalRequest {
    private long tournamentId;
    private Long userId;
    private String mainPosition;
    private String subPosition;
    private String description;
}
