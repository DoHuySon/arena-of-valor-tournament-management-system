package com.g96.base.dto.tournament.referee;

import java.time.LocalDateTime;

import com.g96.base.enums.TournamentRefereeStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentRefereeDTO {
    private Long id;
    private Long userId;
    private String email;
    private String name;
    private String phoneNumber;
    private TournamentRefereeStatus status;
    private LocalDateTime createdAt;
    private Long tournamentId;
    private String tournamentTitle;
    private Integer totalMatches; // Tổng số trận được phân công
}
