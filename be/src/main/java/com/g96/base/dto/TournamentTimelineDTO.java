package com.g96.base.dto;

import java.time.LocalDateTime;
import lombok.Data;

@Data
public class TournamentTimelineDTO {
    private Long id;
    private Long tournamentId;
    private String title;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
}
