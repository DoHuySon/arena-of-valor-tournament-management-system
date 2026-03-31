package com.g96.base.model;

public class GoogleAuthRequest {
    private String accessToken;

    public GoogleAuthRequest() {
    }

    public GoogleAuthRequest(String accessToken) {
        this.accessToken = accessToken;
    }

    public String getAccessToken() {
        return accessToken;
    }

    public void setAccessToken(String accessToken) {
        this.accessToken = accessToken;
    }
}
