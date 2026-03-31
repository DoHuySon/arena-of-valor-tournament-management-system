package com.g96.base.dto;

import java.time.LocalDateTime;

import com.g96.base.enums.RequestStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JoinTeamRequestDTO {
    private Long id;
    private Long teamId;
    private String teamName;
    private String teamLogoUrl;
    private Long userId;
    private Long tournamentId;
    private RequestStatus status;
    private LocalDateTime createdAt; // Lần đầu tiên tạo request
    private LocalDateTime updatedAt; // Lần gửi lại gần nhất
    private LocalDateTime expiredAt;
    private String rejectionReason; // Lý do từ chối (nếu có)
}
