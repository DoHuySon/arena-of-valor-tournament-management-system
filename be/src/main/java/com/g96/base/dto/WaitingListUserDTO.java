package com.g96.base.dto;

import com.g96.base.enums.Position;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WaitingListUserDTO {
    private Long id;
    private Long userId;
    private String userName;
    private String userAvatar;
    private Position mainPosition;
    private Position subPosition;
    private String description;
    private Boolean isSeeking;
    private LocalDateTime createdDate;
}
