package com.g96.base.dto.bracket;

import com.g96.base.enums.MatchStatus;
import com.g96.base.enums.MatchFinishType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatchNodeDTO {
    private Long id;
    private int roundNumber;
    private TeamNodeDTO teamA;
    private TeamNodeDTO teamB;
    private Boolean isBye;
    private MatchNodeDTO leftChild;
    private MatchNodeDTO rightChild;

    // Trạng thái match
    private MatchStatus state;

    // Kết quả cơ bản
    private Long winnerId;
    private Integer scoreA;
    private Integer scoreB;

    // Kết quả chi tiết từng đội
    private MatchFinishType finishType;

    private BracketBranchType branchType;

    private enum BracketBranchType {
        LEFT, RIGHT
    }
}
