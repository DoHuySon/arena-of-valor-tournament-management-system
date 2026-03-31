package com.g96.base.enums;

public enum IneligibleReason {
    NONE, // Đủ điều kiện
    ALREADY_JOINED_AS_INDIVIDUAL, // Đã tham gia với tư cách cá nhân
    ALREADY_IN_A_TEAM, // Đã ở trong 1 đội khác
    TEAM_FULL, // Đội đã đủ người
    EVENT_CLOSED, // Sự kiện đã đóng đăng ký
    AGE_NOT_ELIGIBLE, // Không đủ tuổi
    OTHER, // Lý do khác (ghi rõ trong detailMessage)
    BANNED
}
