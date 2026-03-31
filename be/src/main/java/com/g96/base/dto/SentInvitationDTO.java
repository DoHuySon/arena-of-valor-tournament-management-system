package com.g96.base.dto;

import java.time.LocalDateTime;

import com.g96.base.enums.InviteStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SentInvitationDTO {
    private Long id;
    private String email;
    private String userName; // Tên user nếu đã đăng ký
    private String avatarUrl; // Avatar user nếu đã đăng ký
    private InviteStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime expiredAt;
    private Long daysUntilExpiration; // Số ngày còn lại trước khi hết hạn (chỉ có với PENDING)
    private Long playerId; // ID của user được mời
}
