package com.g96.base.enums;

public enum TeamMemberStatus {
    ACTIVE("active"),
    LEFT("left"),
    REMOVED("removed"),
    INVITED("invited");

    private final String value;

    TeamMemberStatus(String value) {
        this.value = value;
    }

    public String getValue() {
        return value;
    }

    public static TeamMemberStatus fromString(String text) {
        for (TeamMemberStatus status : TeamMemberStatus.values()) {
            if (status.value.equalsIgnoreCase(text)) {
                return status;
            }
        }
        throw new IllegalArgumentException("No constant with text " + text + " found");
    }
}