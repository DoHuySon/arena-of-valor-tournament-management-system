package com.g96.base.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class JoinRequestDTO {
    private Long id;
    private Long requesterId;
    private String requesterName;
    private String requesterAvatar;
    private LocalDateTime createdAt;
    private LocalDateTime expiredAt;
}
