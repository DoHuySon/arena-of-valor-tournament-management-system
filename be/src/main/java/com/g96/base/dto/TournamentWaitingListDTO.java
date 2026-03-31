package com.g96.base.dto;

import java.time.LocalDateTime;

import com.g96.base.enums.Position;

import lombok.Data;

@Data
public class TournamentWaitingListDTO {

    private Long id;

    private Long userId;

    private Long tournamentId;

    private Position mainPosition;

    private Position subPosition;

    private Boolean isSeeking;

    private LocalDateTime createdDate;

    private String description;
}
