package com.g96.base.model;

import lombok.Data;

@Data
public class GoogleUserInfo {
    private String sub; // Google user ID
    private String name;
    private String picture;
    private String email;
    private boolean email_verified;
    private String locale;
}
