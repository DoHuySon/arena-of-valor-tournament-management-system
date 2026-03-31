package com.g96.base.enums;

public enum DefaultRole {
    ADMIN(2L, "ADMIN"),
    PLAYER(1L, "PLAYER"),
    TOURNAMENT_LEADER(3L, "TOURNAMENT_LEADER"),
    REFEREE(4L, "REFEREE");

    private final Long id;
    private final String name;

    DefaultRole(Long id, String name) {
        this.id = id;
        this.name = name;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public static DefaultRole fromId(Long id) {
        for (DefaultRole role : values()) {
            if (role.getId().equals(id)) {
                return role;
            }
        }
        throw new IllegalArgumentException("Invalid role ID: " + id);
    }
}
