package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WaitingListDTO {
    private Long id; // ID của bản ghi WaitingList
    private Long userId;
    private String userName;
    private String userAvatar;
    private String mainPosition;
    private String subPosition; // Vị trí phụ (có thể null)
    private String description;
    private LocalDateTime createdDate;
}