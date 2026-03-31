package com.g96.base.dto.referee;

import com.g96.base.enums.MatchFinishType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FinishMatchRequest {
    private Long matchId;
    private Long winnerId; // ID của đội thắng (từ TournamentRegistration)
    private MatchFinishType finishType; // NORMAL, DOUBLE_FORFEIT, KNOCKOUT
    private Integer scoreA; // Tỉ số team A (nếu có)
    private Integer scoreB; // Tỉ số team B (nếu có)
}
