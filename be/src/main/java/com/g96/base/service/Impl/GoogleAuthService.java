package com.g96.base.service.Impl;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.Collections;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.g96.base.model.GoogleUserInfo;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;

@Service
public class GoogleAuthService {

    @Value("${google.client-id}")
    private String googleClientId;

    /**
     * Xác thực Google access token bằng cách gọi Google UserInfo API
     *
     * @param accessToken - Access token từ Google OAuth
     * @return GoogleIdToken.Payload chứa thông tin user
     * @throws IOException
     * @throws GeneralSecurityException
     */
    public GoogleIdToken.Payload verifyGoogleToken(String accessToken)
            throws GeneralSecurityException, IOException {

        // Tạo verifier với Google Client ID
        GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(
                new NetHttpTransport(),
                GsonFactory.getDefaultInstance())
                .setAudience(Collections.singletonList(googleClientId))
                .build();

        // Verify token
        GoogleIdToken idToken = verifier.verify(accessToken);

        if (idToken != null) {
            return idToken.getPayload();
        } else {
            throw new IllegalArgumentException("Invalid Google token");
        }
    }

    /**
     * Lấy thông tin user từ Google UserInfo API sử dụng access token
     *
     * @param accessToken - Access token từ Google OAuth
     * @return GoogleUserInfo object
     */
    public GoogleUserInfo getUserInfo(String accessToken) throws IOException {
        // Sử dụng Google API để lấy thông tin user
        String url = "https://www.googleapis.com/oauth2/v3/userinfo?access_token=" + accessToken;

        java.net.http.HttpClient client = java.net.http.HttpClient.newHttpClient();
        java.net.http.HttpRequest request = java.net.http.HttpRequest.newBuilder()
                .uri(java.net.URI.create(url))
                .GET()
                .build();

        try {
            java.net.http.HttpResponse<String> response = client.send(
                    request,
                    java.net.http.HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 200) {
                // Parse JSON response
                com.google.gson.Gson gson = new com.google.gson.Gson();
                return gson.fromJson(response.body(), GoogleUserInfo.class);
            } else {
                throw new IOException("Failed to get user info from Google: " + response.statusCode());
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("Request interrupted", e);
        }
    }
}
