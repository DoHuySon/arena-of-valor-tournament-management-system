package com.g96.base.dto.referee;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatchResultRequest {
    private Long matchId;
    private Integer scoreA;
    private Integer scoreB;
    private Long winnerId;
    private String resultImageUrl;
    private String refereeNote;
}
