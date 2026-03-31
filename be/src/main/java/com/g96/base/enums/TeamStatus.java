package com.g96.base.enums;

public enum TeamStatus {
    ACTIVE("active"),
    DELETED("deleted"),
    INACTIVE("inactive");

    private final String value;

    TeamStatus(String value) {
        this.value = value;
    }

    public String getValue() {
        return value;
    }

    public static TeamStatus fromString(String text) {
        for (TeamStatus status : TeamStatus.values()) {
            if (status.value.equalsIgnoreCase(text)) {
                return status;
            }
        }
        throw new IllegalArgumentException("No constant with text " + text + " found");
    }
}