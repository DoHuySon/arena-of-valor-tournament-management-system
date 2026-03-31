package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
public class RegisterTeamRequest {
    private long tournamentId;
    private long teamId;
    private String customTeamName; 
}
