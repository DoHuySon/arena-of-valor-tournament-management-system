package com.g96.base.dto;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class InteractionHistoryDTO {
    private String interactionType; // "SENT_INVITE", "RECEIVED_REQUEST"
    private Long playerId;
    private String playerName;
    private String playerAvatar;
    private String outcome; // "REJECTED", "CANCELLED", "EXPIRED"
    private LocalDateTime date;
}
