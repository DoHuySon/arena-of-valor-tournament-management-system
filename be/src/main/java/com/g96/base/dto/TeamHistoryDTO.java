package com.g96.base.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class TeamHistoryDTO {
    private Long teamId;
    private String teamName;
    private String teamLogo;
    private String memberStatus;
    private String teamStatus;
    private LocalDateTime joinedAt;
    private String role;
}
