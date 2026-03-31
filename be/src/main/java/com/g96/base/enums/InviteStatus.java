package com.g96.base.enums;

public enum InviteStatus {
    PENDING("pending"),
    ACCEPTED("accepted"),
    DECLINED("declined"),
    EXPIRED("expired"),
    BLOCKED("blocked"),
    CANCELLED("cancelled");

    private final String value;

    InviteStatus(String value) {
        this.value = value;
    }

    public String getValue() {
        return value;
    }
}
