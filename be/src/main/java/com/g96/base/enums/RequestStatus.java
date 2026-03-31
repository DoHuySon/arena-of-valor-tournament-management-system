package com.g96.base.enums;

public enum RequestStatus {
    PENDING("pending"),
    ACCEPTED("accepted"),
    DECLINED("declined"),
    EXPIRED("expired"),
    BLOCKED("blocked"),
    CANCELLED("cancelled");

    private final String value;

    RequestStatus(String value) {
        this.value = value;
    }

    public String getValue() {
        return value;
    }
}
