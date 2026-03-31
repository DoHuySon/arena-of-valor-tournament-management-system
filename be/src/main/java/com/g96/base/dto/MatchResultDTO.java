package com.g96.base.dto;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import com.g96.base.dto.match.TeamInfoDTO;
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
public class MatchResultDTO {
    private Long id;
    private String roundName;
    private Integer roundNumber;
    private Integer matchOrder;

    // Team info (nested objects)
    private TeamInfoDTO teamA;
    private TeamInfoDTO teamB;

    // Scores
    private Integer scoreA; // Số game thắng
    private Integer scoreB; // Số game thắng

    // Winner
    private Long winnerId;
    private String winnerName;

    // Match info
    private MatchStatus status;
    private String statusDisplay; // Trạng thái hiển thị tiếng Việt
    private String format;
    private LocalDateTime scheduledTime;
    private LocalDateTime actualStartTime;
    private LocalDateTime actualEndTime;

    // Special flags
    private boolean isBye;
    private boolean isThirdPlace;

    // Finish type - cách kết thúc trận đấu
    private MatchFinishType finishType;

    @Builder.Default
    private List<String> warnings = Collections.emptyList();

    @Builder.Default
    private List<String> errors = Collections.emptyList();
}
