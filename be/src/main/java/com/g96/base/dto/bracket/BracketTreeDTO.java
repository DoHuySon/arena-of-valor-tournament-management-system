package com.g96.base.dto.bracket;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BracketTreeDTO {
    private int totalTeams;
    private int totalRounds;
    private int byeCount;
    private MatchNodeDTO root;
}
