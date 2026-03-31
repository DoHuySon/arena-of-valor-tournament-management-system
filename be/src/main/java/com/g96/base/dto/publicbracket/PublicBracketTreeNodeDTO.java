package com.g96.base.dto.publicbracket;

import com.g96.base.enums.MatchFinishType;
import com.g96.base.enums.MatchStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublicBracketTreeNodeDTO {
    private Long id;
    private Integer roundNumber;
    private PublicTeamDTO teamA;
    private PublicTeamDTO teamB;
    private Integer scoreA;
    private Integer scoreB;
    private MatchStatus state;
    private Long winnerId;
    private MatchFinishType finishType;
    private Boolean isBye;
    private PublicBracketTreeNodeDTO leftChild;
    private PublicBracketTreeNodeDTO rightChild;
}

