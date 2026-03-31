package com.g96.base.service.Impl;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import com.g96.base.dto.RegisterTournamentLeader;
import com.g96.base.dto.UpdateTournamentLeaderRequest;
import com.g96.base.enums.TournamentRefereeStatus;
import com.g96.base.exception.NotFoundException;
import com.g96.base.repository.TournamentRefereeRepository;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.RegisterRequest;
import com.g96.base.enums.DefaultRole;
import com.g96.base.exception.ConflictException;
import com.g96.base.exception.ForbiddenException;
import com.g96.base.model.GoogleUserInfo;
import com.g96.base.model.Role;
import com.g96.base.model.User;
import com.g96.base.repository.UserRepository;
import com.g96.base.security.jwt.JwtTokenProvider;
import com.g96.base.service.IMailService;
import vn.payos.exception.BadRequestException;

@Service
public class AuthService {

    @Value("${app.domain}")
    private String frontendBaseUrl;

    private final UserDetailsService userDetailsService;
    private final AuthenticationManager authenticationManager;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final JwtDecoder jwtDecoder;
    private final UserService userService;
    private final RedisService redisService;
    private final IMailService mailService;
    private final UserRepository userRepository;
    private final CloudinaryService cloudinaryService;
    private final TournamentRefereeRepository tournamentRefereeRepository;

    public AuthService(@Qualifier("customUserDetailsService") UserDetailsService userDetailsService,
            AuthenticationManager authenticationManager, PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider, JwtDecoder jwtDecoder, UserService userService,
            RedisService redisService, IMailService mailService, UserRepository userRepository,
            CloudinaryService cloudinaryService, TournamentRefereeRepository tournamentRefereeRepository) {
        this.userDetailsService = userDetailsService;
        this.authenticationManager = authenticationManager;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.jwtDecoder = jwtDecoder;
        this.userService = userService;
        this.redisService = redisService;
        this.mailService = mailService;
        this.userRepository = userRepository;
        this.cloudinaryService = cloudinaryService;
        this.tournamentRefereeRepository = tournamentRefereeRepository;
    }

    // AuthenticationManager sẽ gọi UserDetailsService để tải thông tin người dùng
    // Sau đó so sánh mật khẩu đã mã hóa với mật khẩu trong cơ sở dữ liệu
    // Nếu khớp, trả về Authentication object với principal là userdetails
    // Nếu không khớp, ném ra BadCredentialsException
    public Authentication authenticateUser(String email, String password) {

        UserDetails user = userDetailsService.loadUserByUsername(email);
        if (!user.isEnabled()) {
            // Gửi lại email xác thực nếu người dùng chưa xác thực
            reSendVerificationEmail(email);
            throw new ForbiddenException("Tài khoản chưa được xác thực.Vui lòng kiểm tra email để xác thực tài khoản!");
        }
        if (!user.isAccountNonLocked()) {
            throw new ForbiddenException("Tài khoản của bạn đã bị vô hiệu hóa");
        }
        System.out.println("PasswordHash: " + passwordEncoder.encode(password));
        try {
            Authentication authentication = authenticationManager
                    .authenticate(new UsernamePasswordAuthenticationToken(user, password, user.getAuthorities()));
            return authentication;
        } catch (BadCredentialsException e) {
            e.printStackTrace();
            throw new ForbiddenException("Sai mật khẩu. Vui lòng thử lại!");
        }

    }

    public String refreshAccessToken(String refreshToken) {
        try {
            Jwt jwt = jwtDecoder.decode(refreshToken);
            String email = jwt.getSubject();
            Instant expiresAt = jwt.getExpiresAt();

            if (expiresAt == null || expiresAt.isBefore(Instant.now())) {
                throw new IllegalArgumentException("Refresh token expired");
            }

            User user = userService.getUserByEmail(email);
            if (user == null || !refreshToken.equals(user.getRefreshToken())) {
                throw new IllegalArgumentException("Refresh token invalid");
            }

            UserDetails userDetails = userDetailsService.loadUserByUsername(email);

            return jwtTokenProvider.generateToken(
                    new UsernamePasswordAuthenticationToken(userDetails, userDetails.getAuthorities()));
        } catch (Exception e) {
            throw new IllegalArgumentException("Refresh token invalid");
        }
    }

    @Transactional
    public void registerUser(RegisterRequest request) {
        boolean existUser = userService.existsByEmail(request.getEmail());
        if (existUser) {
            throw new ConflictException("Email already in use");
        }
        User newUser = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .role(Role.builder().id(DefaultRole.PLAYER.getId()).build()) // Use enum constant
                .isEnabled(false)
                .password(passwordEncoder.encode(request.getPassword()))
                .build();
        userService.createUser(newUser);
        sendVerificationEmail(newUser.getEmail());
    }

    @Transactional
    public void registerTournamentLeader(RegisterTournamentLeader request) {
        boolean existTournamentLeader = userService.existsByEmail(request.getEmail());
        if (existTournamentLeader) {
            throw new ConflictException("Email already in use");
        }
        String generatedName = generateNameFromEmail(request.getEmail());

        String generatedPassword = generateRandomPassword();
        User newTournamentLeader = User.builder()
                .name(generatedName)
                .email(request.getEmail())
                .role(Role.builder().id(DefaultRole.TOURNAMENT_LEADER.getId()).build())
                .isEnabled(true)
                .password(passwordEncoder.encode(generatedPassword))
                .build();
        userService.createUser(newTournamentLeader);
        sendAccountCreatedEmail(newTournamentLeader.getEmail(), generatedName, generatedPassword);
    }

    @Transactional
    public void updateTournamentLeaderByEmail(String currentEmail, UpdateTournamentLeaderRequest request) {
        User tournamentLeader = userService.getUserByEmail(currentEmail);

        if (tournamentLeader.getRole().getId() != 3) {
            throw new BadRequestException("User is not a tournament leader");
        }

        if (!currentEmail.equals(request.getEmail()) && !request.getEmail().isEmpty()) {
            boolean emailExists = userService.existsByEmail(request.getEmail());
            if (emailExists) {
                throw new ConflictException("Email already in use");
            }
            tournamentLeader.setEmail(request.getEmail());
        }
        if (!request.getPassword().isEmpty()) {
            tournamentLeader.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        userService.updateUser(tournamentLeader);
    }

    private String generateNameFromEmail(String email) {
        String localPart = email.split("@")[0];

        String clean = localPart.replace(".", " ")
                .replace("_", " ")
                .replace("-", " ");

        String[] words = clean.split("\\s+");
        StringBuilder displayName = new StringBuilder();

        for (String word : words) {
            if (!word.isEmpty()) {
                displayName.append(Character.toUpperCase(word.charAt(0)));
                if (word.length() > 1) {
                    displayName.append(word.substring(1).toLowerCase());
                }
                displayName.append(" ");
            }
        }

        String result = displayName.toString().trim();
        return result.isEmpty() ? "Tournament Leader" : result;
    }

    private String generateRandomPassword() {
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&";
        SecureRandom random = new SecureRandom();
        StringBuilder sb = new StringBuilder(14);

        for (int i = 0; i < 14; i++) {
            sb.append(chars.charAt(random.nextInt(chars.length())));
        }
        return sb.toString();
    }

    private void sendAccountCreatedEmail(String email, String name, String tempPassword) {
        String subject = "Tài khoản Tournament Leader đã được cấp";
        String[] to = new String[] { email };
        String body = """
                Chào bạn,

                Tài khoản Tournament Leader của bạn đã được cấp thành công!

                Thông tin đăng nhập:
                • Email: %s
                • Mật khẩu tạm thời: %s
                • Tên hiển thị: %s

                Vui lòng đăng nhập và kiểm tra thông tin.
                %s/login
                Trân trọng,
                Ban tổ chức giải đấu
                """.formatted(email, tempPassword, name, frontendBaseUrl);

        mailService.sendPlainTextEmail(to, subject, body);
    }

    public String generateEmailVerificationToken(String email) {
        String token = UUID.randomUUID().toString();
        redisService.deleteVerificationTokenByEmail(email);
        redisService.storeEmailVerificationToken(token, email);
        return token;
    }

    public void sendVerificationEmail(String email) {
        User user = userService.getUserByEmail(email);
        String token = generateEmailVerificationToken(email);
        String[] to = new String[] { email };
        String subject = "[AOV] Xác nhận email đăng ký tài khoản";

        Map<String, Object> templateModel = Map.of(
                "name", user.getName(),
                "verifyUrl", frontendBaseUrl + "/verify-email?token=" + token,
                "frontendBaseUrl", frontendBaseUrl,
                "year", java.time.Year.now().getValue());
        mailService.sendTemplateEmail(to, subject, "email/verify-email", templateModel, null);
    }

    // Chỉ gửi lại email xác thực khi không có email xác thực nào đang tồn tại
    public void reSendVerificationEmail(String email) {
        if (redisService.get(redisService.emailKey(email)) == null) {
            sendVerificationEmail(email);
        }
    }

    @Transactional
    public User verifyEmail(String token) {
        String email = redisService.getEmailByVerificationToken(token);
        if (email == null) {
            throw new IllegalArgumentException("Token invalid or expired");
        }

        User user = userService.getUserByEmail(email);

        user.setEnabled(true);
        userRepository.save(user);

        // Nếu KHÔNG phải referee, xóa token ngay
        // Nếu là referee, giữ token để dùng cho setRefereePassword
        if (user.getRole().getId() != DefaultRole.REFEREE.getId()) {
            redisService.deleteVerificationTokenByEmail(email);
            redisService.delete(token);
        }

        if (user.getRole().getId() == DefaultRole.REFEREE.getId()) {
            tournamentRefereeRepository.findByUserId(user.getId())
                    .ifPresent(ref -> {
                        ref.setStatus(TournamentRefereeStatus.ACTIVE);
                        tournamentRefereeRepository.save(ref);
                    });
        }

        return user; // Trả về user để frontend biết role
    }

    // --- Password reset methods ---

    public String generatePasswordResetToken(String email) {
        String token = UUID.randomUUID().toString();
        redisService.deletePasswordResetTokenByEmail(email);
        redisService.storePasswordResetToken(token, email);
        return token;
    }

    public void sendPasswordResetEmail(String email) {
        if (redisService.isRateLimited("forgot:" + email, 3, 60)) {
            throw new IllegalArgumentException("Bạn đã yêu cầu quá nhiều lần. Vui lòng thử lại sau 1 phút.");
        }
        User user = userService.getUserByEmail(email);
        if (user == null) {
            // Security: không tiết lộ email có tồn tại hay không
            return;
        }
        if (!user.isEnabled()) {
            return;
        }

        String token = generatePasswordResetToken(email);
        String[] to = new String[] { email };
        String subject = "[AOV Tournament] Đặt lại mật khẩu";

        Map<String, Object> templateModel = Map.of(
                "name", user.getName(),
                "resetUrl", frontendBaseUrl + "/reset-password?token=" + token,
                "frontendBaseUrl", frontendBaseUrl,
                "year", java.time.Year.now().getValue());

        mailService.sendTemplateEmail(to, subject, "email/reset-password", templateModel, null);
    }

    @Transactional
    public void resetPassword(String token, String newPassword) {
        String email = redisService.getPasswordResetEmail(token);

        if (email == null) {
            throw new IllegalArgumentException("Token không hợp lệ hoặc đã hết hạn");
        }

        User user = userService.getUserByEmail(email);
        if (user == null) {
            throw new IllegalArgumentException("User not found");
        }

        // Update password
        user.setPassword(passwordEncoder.encode(newPassword));
        // Vô hiệu refresh token cũ (nếu có)
        user.setRefreshToken(null);
        userService.updateUser(user);

        // Delete token after use
        redisService.deletePasswordResetToken(token);
    }

    /**
     * Set password cho referee sau khi xác thực email
     * Chỉ dùng cho referee (role=4)
     */
    @Transactional
    public void setRefereePassword(String token, String password, String confirmPassword) {
        // Kiểm tra password và confirmPassword khớp nhau
        if (!password.equals(confirmPassword)) {
            throw new IllegalArgumentException("Mật khẩu và xác nhận mật khẩu không khớp");
        }

        // Lấy email từ token
        String email = redisService.getEmailByVerificationToken(token);
        if (email == null) {
            throw new IllegalArgumentException("Token không hợp lệ hoặc đã hết hạn");
        }

        User user = userService.getUserByEmail(email);
        if (user == null) {
            throw new IllegalArgumentException("User không tồn tại");
        }

        // Kiểm tra user có phải là referee không
        if (user.getRole().getId() != DefaultRole.REFEREE.getId()) {
            throw new IllegalArgumentException("Chỉ trọng tài mới được sử dụng chức năng này");
        }

        // Set password
        user.setPassword(passwordEncoder.encode(password));
        userRepository.save(user);

        // Xóa token sau khi dùng
        redisService.delete(token);
    }

    public String getEmailByResetToken(String token) {
        return redisService.getPasswordResetEmail(token);
    }

    @Transactional
    public Authentication authenticationWithGoogle(GoogleUserInfo googleUserInfo) {
        User user = userRepository.findByEmail(googleUserInfo.getEmail());
        if (user == null) {
            // Create user first without avatar
            user = User.builder()
                    .name(googleUserInfo.getName())
                    .email(googleUserInfo.getEmail())
                    .avatarUrl(null) // Will be updated async
                    .role(Role.builder().id(DefaultRole.PLAYER.getId()).name(DefaultRole.PLAYER.getName()).build())
                    .isEnabled(true)
                    .password(null) // New Google user - needs to set password
                    .build();

            try {
                userService.createUser(user);

                // Upload avatar asynchronously in background
                if (googleUserInfo.getPicture() != null && !googleUserInfo.getPicture().isEmpty()) {
                    String userEmail = googleUserInfo.getEmail();
                    cloudinaryService.uploadImageFromUrl(googleUserInfo.getPicture())
                            .thenAccept(avatarUrl -> {
                                User existingUser = userRepository.findByEmail(userEmail);
                                if (existingUser != null) {
                                    existingUser.setAvatarUrl(avatarUrl);
                                    userRepository.save(existingUser);
                                }
                            })
                            .exceptionally(ex -> {
                                System.err.println("Failed to upload Google avatar: " + ex.getMessage());
                                return null;
                            });
                }
            } catch (Exception e) {
                e.printStackTrace();
                throw new RuntimeException("Error creating user with Google authentication: " + e.getMessage());
            }
        } else {
            if (!user.isAccountNonLocked()) {
                throw new ForbiddenException("Tài khoản của bạn đã bị vô hiệu hóa");
            }
            // Auto verify email if user logged in with Google (Google already verified the
            // email)
            if (!user.isEnabled()) {
                user.setEnabled(true);
                userRepository.save(user);
            }
        }
        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        return new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
    }
}
