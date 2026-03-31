package com.g96.base.enums;

public enum Position {
    TOP("Đường trên"),
    JUNGLE("Rừng"),
    MID("Đường giữa"),
    ADC("Xạ thủ"),
    SUPPORT("Hỗ trợ"),
    ALL("Tất cả");

    private final String displayName;

    Position(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
