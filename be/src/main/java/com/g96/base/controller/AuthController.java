package com.g96.base.controller;

import java.time.Instant;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.AuthRequest;
import com.g96.base.dto.AuthResponse;
import com.g96.base.dto.RegisterRequest;
import com.g96.base.dto.RegisterTournamentLeader;
import com.g96.base.dto.SetPasswordRequest;
import com.g96.base.dto.UpdateTournamentLeaderRequest;
import com.g96.base.model.GoogleAuthRequest;
import com.g96.base.model.GoogleUserInfo;
import com.g96.base.model.RestResponse;
import com.g96.base.security.jwt.JwtTokenProvider;
import com.g96.base.service.Impl.AuthService;
import com.g96.base.service.Impl.GoogleAuthService;
import com.g96.base.service.Impl.RedisService;
import com.g96.base.service.Impl.UserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtTokenProvider jwtTokenProvider;
    private final RedisService redisService;
    private final JwtDecoder jwtDecoder;
    private final UserService userService;
    private final GoogleAuthService googleAuthService;
    private final PasswordEncoder passwordEncoder;

    public AuthController(AuthService authService, JwtTokenProvider jwtTokenProvider,
            RedisService redisService, JwtDecoder jwtDecoder,
            UserService userService, GoogleAuthService googleAuthService,
            PasswordEncoder passwordEncoder) {
        this.authService = authService;
        this.jwtTokenProvider = jwtTokenProvider;
        this.redisService = redisService;
        this.jwtDecoder = jwtDecoder;
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
        this.googleAuthService = googleAuthService;
    }

    @PostMapping("/login")
    public ResponseEntity<RestResponse<?>> login(@RequestBody @Valid AuthRequest authRequest) {

        // Authenticate user
        Authentication authentication = authService.authenticateUser(authRequest.getEmail(),
                authRequest.getPassword());

        // Generate JWT token
        String token = jwtTokenProvider.generateToken(authentication);

        // Generate refresh token
        String refreshToken = jwtTokenProvider.generateRefreshToken(authentication.getName());
        var user = userService.getUserByEmail(authentication.getName());
        user.setRefreshToken(refreshToken);
        userService.updateUser(user);

        RestResponse<AuthResponse> response = new RestResponse<>();
        response.setCode(HttpStatus.OK.value());
        response.setMessage("Login success");
        response.setData(AuthResponse.builder()
                .accessToken(token)
                .refreshToken(refreshToken)
                .build());
        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    // Refresh access token using refresh token
    @PostMapping("/refresh-token")
    public ResponseEntity<RestResponse<?>> refreshToken(@RequestHeader("refresh-token") String refreshToken) {
        String newAccessToken = authService.refreshAccessToken(refreshToken);
        RestResponse<String> response = new RestResponse<>();
        response.setCode(HttpStatus.OK.value());
        response.setMessage("Refresh token success");
        response.setData(newAccessToken);
        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<RestResponse<?>> logout(@RequestHeader(value = "Authorization") String accessToken) {
        try {
            if (accessToken.startsWith("Bearer ")) {
                accessToken = accessToken.substring(7);
            }
            Jwt jwt = jwtDecoder.decode(accessToken);
            String jti = jwt.getId();
            var expiresAt = jwt.getExpiresAt();
            if (expiresAt != null) {
                long ttl = expiresAt.getEpochSecond() - Instant.now().getEpochSecond();
                redisService.addToBlacklist(jti, ttl);
            }
            String email = jwt.getSubject();
            if (userService.existsByEmail(email)) {
                var user = userService.getUserByEmail(email);
                user.setRefreshToken(null);
                userService.updateUser(user);
            }
        } catch (Exception e) {
            // token invalid hoặc expired -> ignore
        }

        RestResponse<String> response = new RestResponse<>();
        response.setCode(HttpStatus.OK.value());
        response.setMessage("Logout success");
        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    @PostMapping("/register")
    public ResponseEntity<RestResponse<String>> registerUser(@Valid @RequestBody RegisterRequest request) {
        RestResponse<String> response = new RestResponse<>();
        authService.registerUser(request);
        response.setCode(HttpStatus.CREATED.value());
        response.setMessage("User registered successfully");
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/register-tournament-leader")
    public ResponseEntity<RestResponse<String>> registerTournamentLeader(
            @Valid @RequestBody RegisterTournamentLeader request) {
        RestResponse<String> response = new RestResponse<>();
        authService.registerTournamentLeader(request);
        response.setCode(HttpStatus.CREATED.value());
        response.setMessage("Tournament Leader registered successfully");
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/tournament-leaders/{currentEmail}")
    public ResponseEntity<RestResponse<String>> updateTournamentLeader(
            @PathVariable String currentEmail,
            @Valid @RequestBody UpdateTournamentLeaderRequest request) {

        RestResponse<String> response = new RestResponse<>();
        authService.updateTournamentLeaderByEmail(currentEmail, request);
        response.setCode(HttpStatus.OK.value());
        response.setMessage("Tournament Leader updated successfully");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/verify-email")
    public ResponseEntity<RestResponse<?>> verifyEmail(@RequestParam String token) {
        RestResponse<Map<String, Object>> response = new RestResponse<>();
        var user = authService.verifyEmail(token);

        // Trả về roleId để frontend biết có phải referee không
        Map<String, Object> data = Map.of(
                "roleId", user.getRole().getId(),
                "roleName", user.getRole().getName(),
                "email", user.getEmail());

        response.setCode(HttpStatus.OK.value());
        response.setMessage("Email verified successfully");
        response.setData(data);
        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    @GetMapping("/email-by-token")
    public ResponseEntity<RestResponse<String>> getEmailByToken(@RequestParam String token) {
        RestResponse<String> response = new RestResponse<>();
        String email = redisService.getEmailByVerificationToken(token);
        response.setCode(HttpStatus.OK.value());
        response.setMessage("Get email by token success");
        response.setData(email);
        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<RestResponse<String>> forgotPassword(
            @Valid @RequestBody com.g96.base.dto.ForgotPasswordRequest request) {
        RestResponse<String> response = new RestResponse<>();
        authService.sendPasswordResetEmail(request.getEmail());
        response.setCode(HttpStatus.OK.value());
        response.setMessage("Link đặt lại mật khẩu đã được gửi vào email của bạn");
        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<RestResponse<String>> resetPassword(
            @Valid @RequestBody com.g96.base.dto.ResetPasswordRequest request) {
        RestResponse<String> response = new RestResponse<>();
        authService.resetPassword(request.getToken(), request.getNewPassword());
        response.setCode(HttpStatus.OK.value());
        response.setMessage("Mật khẩu đã được đặt lại thành công");
        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    @PostMapping("/set-referee-password")
    public ResponseEntity<RestResponse<String>> setRefereePassword(
            @Valid @RequestBody com.g96.base.dto.SetRefereePasswordRequest request) {
        RestResponse<String> response = new RestResponse<>();
        authService.setRefereePassword(request.getToken(), request.getPassword(), request.getConfirmPassword());
        response.setCode(HttpStatus.OK.value());
        response.setMessage("Đặt mật khẩu thành công");
        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    @GetMapping("/email-by-reset-token")
    public ResponseEntity<RestResponse<String>> getEmailByResetToken(@RequestParam String token) {
        RestResponse<String> response = new RestResponse<>();
        String email = authService.getEmailByResetToken(token);
        response.setCode(HttpStatus.OK.value());
        response.setData(email);
        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    @PostMapping("/google")
    public ResponseEntity<RestResponse<AuthResponse>> loginWithGoogle(
            @Valid @RequestBody GoogleAuthRequest request) {
        try {
            // Verify Google token and get user info
            GoogleUserInfo googleUser = googleAuthService.getUserInfo(request.getAccessToken());

            Authentication authentication = authService.authenticationWithGoogle(googleUser);

            String accessToken = jwtTokenProvider.generateToken(authentication);
            String refreshToken = jwtTokenProvider.generateRefreshToken(authentication.getName());

            var user = userService.getUserByEmail(authentication.getName());
            user.setRefreshToken(refreshToken);
            userService.updateUser(user);

            // Check if user needs to set password (new Google user)
            boolean needSetPassword = user.getPassword() == null || user.getPassword().isEmpty();

            RestResponse<AuthResponse> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Google login success");
            response.setData(AuthResponse.builder()
                    .accessToken(accessToken)
                    .refreshToken(refreshToken)
                    .needSetPassword(needSetPassword)
                    .build());

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            RestResponse<AuthResponse> response = new RestResponse<>();
            response.setCode(HttpStatus.UNAUTHORIZED.value());
            response.setMessage("Google authentication failed: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
    }

    @PostMapping("/set-password")
    public ResponseEntity<RestResponse<String>> setPassword(
            @RequestHeader("Authorization") String authHeader,
            @Valid @RequestBody SetPasswordRequest request) {
        try {
            // Extract token from header
            String token = authHeader.replace("Bearer ", "");
            Jwt jwt = jwtDecoder.decode(token);
            String email = jwt.getSubject();

            // Check if password matches confirm
            if (!request.getPassword().equals(request.getConfirmPassword())) {
                RestResponse<String> response = new RestResponse<>();
                response.setCode(HttpStatus.BAD_REQUEST.value());
                response.setMessage("Mật khẩu và xác nhận mật khẩu không khớp");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            // Get user and check if password is null (Google user)
            var user = userService.getUserByEmail(email);
            if (user.getPassword() != null && !user.getPassword().isEmpty()) {
                RestResponse<String> response = new RestResponse<>();
                response.setCode(HttpStatus.BAD_REQUEST.value());
                response.setMessage("Tài khoản đã có mật khẩu");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            // Set password
            user.setPassword(passwordEncoder.encode(request.getPassword()));
            userService.updateUser(user);

            RestResponse<String> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Đặt mật khẩu thành công");
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            RestResponse<String> response = new RestResponse<>();
            response.setCode(HttpStatus.UNAUTHORIZED.value());
            response.setMessage("Không thể đặt mật khẩu: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
    }
}
