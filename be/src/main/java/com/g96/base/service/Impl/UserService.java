package com.g96.base.service.Impl;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

import com.g96.base.repository.TournamentRosterRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.g96.base.dto.UserDTO;
import com.g96.base.enums.Gender;
import com.g96.base.exception.NotFoundException;
import com.g96.base.mapper.UserMapper;
import com.g96.base.model.User;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IUserService;

import jakarta.transaction.Transactional;

@Service
public class UserService implements IUserService {
    private final UserRepository userRepository;
    private final TournamentRosterRepository tournamentRosterRepository;
    private final UserMapper userMapper;
    private final CloudinaryService cloudinaryService;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, TournamentRosterRepository tournamentRosterRepository,
            UserMapper userMapper, CloudinaryService cloudinaryService,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.tournamentRosterRepository = tournamentRosterRepository;
        this.userMapper = userMapper;
        this.cloudinaryService = cloudinaryService;
        this.passwordEncoder = passwordEncoder;
    }

    // @Cacheable(value = "users", key = "'all'")
    public Collection<UserDTO> getAllUsers() {
        return userRepository.findAll().stream()
                .map(u -> userMapper.toDTO(u))
                .toList();
    }

    public User getUserByEmail(String email) {
        User user = userRepository.findByEmail(email);
        if (user == null) {
            throw new NotFoundException("User not found");
        }
        return user;
    }

    public boolean existsByEmail(String email) {
        return userRepository.findByEmail(email) != null;
    }

    public boolean existsByPhoneNumber(String phoneNumber) {
        return userRepository.existsByPhoneNumber(phoneNumber);
    }

    public boolean existsByIdentityCard(String identityCard) {
        return userRepository.existsByIdentityCard(identityCard);
    }

    public User getAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new NotFoundException("No authenticated user found");
        }

        // Fetch fresh user data from database using email from security context
        User user = userRepository.findByEmail(authentication.getName());
        if (user == null) {
            throw new NotFoundException("User not found");
        }
        return user;
    }

    @Override
    public User getUserById(long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("User not found"));
    }

    public UserDTO getUserByIdd(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found with id: " + userId));

        return convertToDTO(user);
    }

    private UserDTO convertToDTO(User user) {
        return UserDTO.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .phoneNumber(user.getPhoneNumber())
                .avatarUrl(user.getAvatarUrl())
                .dateOfBirth(user.getDateOfBirth())
                .gender(user.getGender())
                .identityCard(user.getIdentityCard())
                .identityCardIssueDate(user.getIdentityCardIssueDate())
                .identityCardIssuePlace(user.getIdentityCardIssuePlace())
                .identityCardFrontImage(user.getIdentityCardFrontImage())
                .identityCardBackImage(user.getIdentityCardBackImage())
                .studentCardImage(user.getStudentCardImage())
                .role(user.getRole().getName())
                .bankName(user.getBankName())
                .bankAccountNumber(user.getBankAccountNumber())
                .bankAccountOwnerName(user.getBankAccountOwnerName())
                .build();
    }

    @Override
    public User createUser(User user) {
        return userRepository.save(user);
    }

    @Override
    public void deleteUser(long id) {
        userRepository.deleteById(id);
    }

    @Override
    @Transactional
    public UserDTO updateProfile(Long userId, String name, MultipartFile avatar) {
        try {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            // Cập nhật tên nếu có
            if (name != null && !name.isBlank()) {
                user.setName(name);
            }

            // Cập nhật avatar
            if (avatar != null && !avatar.isEmpty()) {
                // Xóa ảnh cũ nếu có
                if (user.getAvatarUrl() != null && !user.getAvatarUrl().isBlank()) {
                    cloudinaryService.deleteImage(user.getAvatarUrl()).join();
                }

                // Upload ảnh mới
                String imageUrl = cloudinaryService.uploadImage(avatar).join();
                user.setAvatarUrl(imageUrl);
            }

            User saved = userRepository.save(user);

            return UserDTO.builder()
                    .id(saved.getId())
                    .name(saved.getName())
                    .email(saved.getEmail())
                    .role(saved.getRole().getName())
                    .avatarUrl(saved.getAvatarUrl())
                    .build();
        } catch (Exception e) {
            throw new RuntimeException("Failed to update profile: " + e.getMessage(), e);
        }
    }

    /**
     * Validate định dạng số điện thoại Việt Nam
     * - Bắt đầu bằng 0
     * - Tổng cộng 10 chữ số
     * - Các đầu số hợp lệ: 03, 05, 07, 08, 09
     */
    private boolean isValidVietnamesePhoneNumber(String phoneNumber) {
        if (phoneNumber == null || phoneNumber.trim().isEmpty()) {
            return false;
        }

        String phone = phoneNumber.trim();

        // Regex cho số điện thoại Việt Nam:
        // - Bắt đầu bằng 0 theo sau bởi (3|5|7|8|9) và 8 chữ số nữa (tổng 10 số)
        String regex = "^0(2|3|5|7|8|9)[0-9]{8}$";

        return phone.matches(regex);
    }

    @Override
    @Transactional
    public UserDTO updateUserInfo(
            Long userId,
            String name,
            String phoneNumber,
            LocalDate dateOfBirth,
            Gender gender,
            String identityCard,
            LocalDate identityCardIssueDate,
            String identityCardIssuePlace,
            MultipartFile identityCardFrontImage,
            MultipartFile identityCardBackImage,
            MultipartFile studentCardImage,
            String bankName,
            String bankAccountNumber,
            String bankAccountOwnerName) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (name != null && !name.trim().isEmpty())
            user.setName(name);

        // Validate và set phone number
        if (phoneNumber != null && !phoneNumber.trim().isEmpty()) {
            String phone = phoneNumber.trim();
            // Validate định dạng số điện thoại Việt Nam
            if (!isValidVietnamesePhoneNumber(phone)) {
                throw new IllegalArgumentException(
                        "Số điện thoại không hợp lệ. Vui lòng nhập số điện thoại Việt Nam hợp lệ (10 chữ số, bắt đầu bằng 0)");
            }
            user.setPhoneNumber(phone);
        }

        if (dateOfBirth != null)
            user.setDateOfBirth(dateOfBirth);
        if (gender != null)
            user.setGender(gender);
        // Chỉ set identityCard nếu có giá trị thực (không phải chuỗi rỗng)
        // Để tránh lỗi duplicate entry với UNIQUE constraint
        if (identityCard != null && !identityCard.trim().isEmpty())
            user.setIdentityCard(identityCard);
        if (identityCardIssueDate != null)
            user.setIdentityCardIssueDate(identityCardIssueDate);
        if (identityCardIssuePlace != null && !identityCardIssuePlace.trim().isEmpty())
            user.setIdentityCardIssuePlace(identityCardIssuePlace);

        // Identity Card Front Image
        if (identityCardFrontImage != null && !identityCardFrontImage.isEmpty()) {
            try {
                if (user.getIdentityCardFrontImage() != null && !user.getIdentityCardFrontImage().isBlank()) {
                    cloudinaryService.deleteImage(user.getIdentityCardFrontImage()).join();
                }
            } catch (Exception ignored) {
            }
            String url = cloudinaryService.uploadImage(identityCardFrontImage).join();
            user.setIdentityCardFrontImage(url);
        }

        // Identity Card Back Image
        if (identityCardBackImage != null && !identityCardBackImage.isEmpty()) {
            try {
                if (user.getIdentityCardBackImage() != null && !user.getIdentityCardBackImage().isBlank()) {
                    cloudinaryService.deleteImage(user.getIdentityCardBackImage()).join();
                }
            } catch (Exception ignored) {
            }
            String url = cloudinaryService.uploadImage(identityCardBackImage).join();
            user.setIdentityCardBackImage(url);
        }

        // Student Card Image
        if (studentCardImage != null && !studentCardImage.isEmpty()) {
            try {
                if (user.getStudentCardImage() != null && !user.getStudentCardImage().isBlank()) {
                    cloudinaryService.deleteImage(user.getStudentCardImage()).join();
                }
            } catch (Exception ignored) {
            }
            String url = cloudinaryService.uploadImage(studentCardImage).join();
            user.setStudentCardImage(url);
        }

        // Kiểm tra trước khi save
        System.out.println("Front: " + user.getIdentityCardFrontImage());
        System.out.println("Back: " + user.getIdentityCardBackImage());
        System.out.println("Student: " + user.getStudentCardImage());

        // Bank Info Validation and Setting
        if (bankName != null && !bankName.trim().isEmpty()) {
            String trimmedBankName = bankName.trim();
            if (trimmedBankName.length() > 100) {
                throw new IllegalArgumentException("Tên ngân hàng không được vượt quá 100 ký tự");
            }
            user.setBankName(trimmedBankName);
        }

        if (bankAccountNumber != null && !bankAccountNumber.trim().isEmpty()) {
            String trimmedAccountNumber = bankAccountNumber.trim();
            // Validate: only digits, 6-20 characters
            if (!trimmedAccountNumber.matches("^[0-9]{6,20}$")) {
                throw new IllegalArgumentException("Số tài khoản phải là 6-20 chữ số");
            }
            user.setBankAccountNumber(trimmedAccountNumber);
        }

        if (bankAccountOwnerName != null && !bankAccountOwnerName.trim().isEmpty()) {
            String trimmedOwnerName = bankAccountOwnerName.trim().toUpperCase();
            // Validate: uppercase letters and spaces only, max 100 chars
            if (!trimmedOwnerName.matches("^[A-Z ]{1,100}$")) {
                throw new IllegalArgumentException(
                        "Tên chủ tài khoản chỉ được chứa chữ cái viết hoa và khoảng trắng (không dấu), tối đa 100 ký tự");
            }
            user.setBankAccountOwnerName(trimmedOwnerName);
        }

        User saved = userRepository.save(user);
        return toUserDTO(saved);
    }

    @Override
    public void updateUser(User user) {
        var existUser = getUserById(user.getId());
        user.setEmail(existUser.getEmail());
        userRepository.save(user);
    }

    @Transactional
    public void updatePassword(Long userId, String currentPassword, String newPassword) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Kiểm tra mật khẩu hiện tại
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new RuntimeException("Mật khẩu hiện tại không đúng");
        }

        // Mã hóa mật khẩu mới
        String encodedPassword = passwordEncoder.encode(newPassword);
        user.setPassword(encodedPassword);

        userRepository.save(user);
    }

    /**
     * Tìm kiếm người dùng theo từ khóa (tên hoặc email)
     * 
     * @param keyword      Từ khóa tìm kiếm
     * @param tournamentId ID giải đấu (optional)
     * @return Danh sách UserSearchDTO
     */
    public java.util.List<com.g96.base.dto.UserSearchDTO> searchUsers(String keyword, Long tournamentId) {
        // Tìm kiếm theo tên hoặc email (case insensitive)
        java.util.List<User> users = userRepository.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                keyword, keyword);

        // Chuyển đổi sang DTO
        return users.stream()
                .filter(user -> user.isEnabled()) // Chỉ lấy user đã kích hoạt
                .limit(20) // Giới hạn kết quả
                .map(user -> {
                    com.g96.base.dto.UserSearchDTO dto = new com.g96.base.dto.UserSearchDTO();
                    dto.setId(user.getId());
                    dto.setName(user.getName());
                    dto.setEmail(user.getEmail());
                    dto.setAvatarUrl(user.getAvatarUrl());
                    return dto;
                })
                .collect(java.util.stream.Collectors.toList());
    }

    private UserDTO toUserDTO(User user) {
        if (user == null)
            return null;
        int participatedCount = tournamentRosterRepository
                .countDistinctTournamentsByUserId(user.getId());

        return UserDTO.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .phoneNumber(user.getPhoneNumber())
                .avatarUrl(user.getAvatarUrl())
                .dateOfBirth(user.getDateOfBirth())
                .gender(user.getGender())
                .identityCard(user.getIdentityCard())
                .identityCardIssueDate(user.getIdentityCardIssueDate())
                .identityCardIssuePlace(user.getIdentityCardIssuePlace())
                .identityCardFrontImage(user.getIdentityCardFrontImage())
                .identityCardBackImage(user.getIdentityCardBackImage())
                .studentCardImage(user.getStudentCardImage())
                .role(user.getRole().getName())
                .bankName(user.getBankName())
                .bankAccountNumber(user.getBankAccountNumber())
                .bankAccountOwnerName(user.getBankAccountOwnerName())
                .tournaments(null)
                .tournamentCount(user.getCreatedTournaments() != null ? user.getCreatedTournaments().size() : 0)
                .tournamentParticipatedCount(participatedCount)
                .isEnabled(user.isEnabled())
                .isAccountNonLocked(user.isAccountNonLocked())
                .build();
    }

    public List<UserDTO> getUsersByRoleId(Long roleId) {
        if (roleId == null || roleId <= 0) {
            throw new IllegalArgumentException("Role ID không hợp lệ");
        }
        List<User> users = userRepository.findByRoleId(roleId);
        if (users.isEmpty()) {
            throw new RuntimeException("Không tìm thấy user nào với roleId = " + roleId);
        }
        return users.stream()
                .map(this::toUserDTO)
                .toList();
    }

    public Page<UserDTO> getUsersByRoleIdPaged(Long roleId, Pageable pageable) {
        if (roleId == null || roleId <= 0) {
            throw new IllegalArgumentException("Role ID không hợp lệ");
        }
        Page<User> page = userRepository.findByRole_Id(roleId, pageable);
        return page.map(this::toUserDTO);
    }

    public User toggleUserStatus(Long userId, boolean accountNonLocked) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng với ID: " + userId));
        user.setAccountNonLocked(accountNonLocked);
        return userRepository.save(user);
    }

    /**
     * Search users by email for manual ban
     */
    public List<com.g96.base.dto.UserSearchDTO> searchUsersByEmail(String emailQuery) {
        if (emailQuery == null || emailQuery.trim().isEmpty()) {
            return List.of();
        }

        List<User> users = userRepository.findByEmailContainingIgnoreCase(emailQuery.trim());
        System.out.println("Found " + users.size() + " users matching email query: " + emailQuery);

        List<com.g96.base.dto.UserSearchDTO> result = users.stream()
                .filter(user -> {
                    boolean isPlayer = user.getRole() != null && "PLAYER".equals(user.getRole().getName());
                    if (!isPlayer) {
                        System.out.println("Filtered out user: " + user.getEmail() + " with role: " +
                                (user.getRole() != null ? user.getRole().getName() : "null"));
                    }
                    return isPlayer;
                })
                .limit(10) // Limit to 10 results
                .map(user -> com.g96.base.dto.UserSearchDTO.builder()
                        .id(user.getId())
                        .email(user.getEmail())
                        .name(user.getName())
                        .avatarUrl(user.getAvatarUrl())
                        .build())
                .toList();

        System.out.println("Returning " + result.size() + " users after filtering");
        return result;
    }
}
