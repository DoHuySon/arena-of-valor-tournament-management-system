package com.g96.base.dto.publicbracket;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublicBracketTreeDTO {
    private Integer totalTeams;
    private Integer totalRounds;
    private Integer byeCount;
    private PublicBracketTreeNodeDTO root;
}

