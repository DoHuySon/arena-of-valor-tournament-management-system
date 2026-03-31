package com.g96.base.enums;

public enum TeamMemberRole {
    LEADER("leader"),
    OFFICIAL("official"),   
    RESERVE("reserve");

    private final String value;

    TeamMemberRole(String value) {
        this.value = value;
    }

    public String getValue() {
        return value;
    }

    public static TeamMemberRole fromString(String text) {
        for (TeamMemberRole role : TeamMemberRole.values()) {
            if (role.value.equalsIgnoreCase(text)) {
                return role;
            }
        }
        throw new IllegalArgumentException("No constant with text " + text + " found");
    }
}
