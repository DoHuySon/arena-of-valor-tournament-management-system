package com.g96.base.dto.referee;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatchRefereeDTO {
    private Long matchId;
    private Long tournamentRefereeId;
    private String phoneNumber;
    private String refereeName;
}
