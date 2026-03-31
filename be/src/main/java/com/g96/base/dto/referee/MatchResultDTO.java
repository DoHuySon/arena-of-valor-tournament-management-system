package com.g96.base.dto.referee;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatchResultDTO {
    private Long matchId;
    private String resultImageUrl;
    private String refereeNote;
}
