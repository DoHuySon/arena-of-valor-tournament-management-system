package com.g96.base.dto;

import lombok.Builder;

@Builder
public class AuthResponse {
    private String accessToken;
    private String refreshToken;
    private Boolean needSetPassword;

    public AuthResponse(String accessToken, String refreshToken) {
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        this.needSetPassword = false;
    }

    public AuthResponse(String accessToken, String refreshToken, Boolean needSetPassword) {
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        this.needSetPassword = needSetPassword;
    }

    public String getAccessToken() {
        return accessToken;
    }

    public String getRefreshToken() {
        return refreshToken;
    }

    public Boolean getNeedSetPassword() {
        return needSetPassword;
    }
}
