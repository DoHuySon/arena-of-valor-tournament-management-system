package com.g96.base.dto.referee;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DisqualifyTeamRequest {
    private Long registrationId;
    private Long matchId;
    private String reason;
}