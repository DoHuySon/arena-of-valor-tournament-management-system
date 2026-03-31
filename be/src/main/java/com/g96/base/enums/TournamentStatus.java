package com.g96.base.enums;

public enum TournamentStatus {
    PLANNING("Lên lịch"),
    UPCOMING("Sắp mở đăng ký"),
    REGISTRATION_OPEN("Đang mở đăng ký"),
    REGISTRATION_CLOSE("Đóng đăng ký"),
    ONGOING("Đang thi đấu"),
    FINISHED("Kết thúc"),
    CANCELLED("Đã hủy");

    private final String displayName;

    TournamentStatus(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
