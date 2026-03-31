package com.g96.base.dto.match;

import com.g96.base.enums.MatchFinishType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EditMatchResultPayload {
    private Integer scoreA;
    private Integer scoreB;
    private Long winnerId;
    private MatchFinishType finishType;
    private String reason;
}

