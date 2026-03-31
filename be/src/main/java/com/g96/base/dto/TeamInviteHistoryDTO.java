package com.g96.base.dto;

import java.time.LocalDateTime;

import com.g96.base.enums.InviteStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeamInviteHistoryDTO {
    private Long id;
    private String email;
    private String userName; // Nếu user có trong hệ thống
    private String avatarUrl; // Avatar của user nếu có
    private InviteStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime expiredAt;
    private String invitedBy; // Tên người mời
}