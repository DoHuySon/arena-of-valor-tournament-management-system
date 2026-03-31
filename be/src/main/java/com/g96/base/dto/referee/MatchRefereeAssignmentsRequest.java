package com.g96.base.dto.referee;

import java.util.List;

import lombok.Data;

@Data
public class MatchRefereeAssignmentsRequest {
    private List<MatchRefereeDTO> assignments;
}

