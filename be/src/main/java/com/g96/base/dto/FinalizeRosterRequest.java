package com.g96.base.dto;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FinalizeRosterRequest {
    private Long tournamentId;
    private Long teamId;
    private List<RosterMemberInfoDTO> members;
}
