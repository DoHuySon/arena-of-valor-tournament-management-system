package com.g96.base.service;

import java.io.IOException;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;

import com.g96.base.dto.UserDTO;
import com.g96.base.enums.Gender;
import com.g96.base.model.User;

public interface IUserService {

    User getUserById(long id);

    Collection<UserDTO> getAllUsers();

    User createUser(User user);

    void updatePassword(Long userId, String currentPassword, String newPassword);

    void deleteUser(long id);

    User getAuthenticatedUser();

    UserDTO updateProfile(Long userId, String name, MultipartFile avatar) throws IOException;

    UserDTO updateUserInfo(Long userId,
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
            String bankAccountOwnerName);

    void updateUser(User user);

    List<UserDTO> getUsersByRoleId(Long role);

    Page<UserDTO> getUsersByRoleIdPaged(Long roleId, Pageable pageable);

    User toggleUserStatus(Long userId, boolean enabled);
}
