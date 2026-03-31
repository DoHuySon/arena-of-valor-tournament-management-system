package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor

public class RosterMemberInfoDTO {
    private Long userId;
    private String gameId;      // UID trong game
    private String inGameName;    // Tên trong game
}
