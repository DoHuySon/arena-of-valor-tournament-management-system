package com.g96.base.dto.referee;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CheckInTeamRequest {
    private Long registrationId;
    private Long matchId;
}