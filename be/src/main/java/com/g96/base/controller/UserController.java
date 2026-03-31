package com.g96.base.controller;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.g96.base.dto.ToggleUserStatusRequestDTO;
import com.g96.base.model.Ban;
import com.g96.base.repository.BanRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.g96.base.dto.ChangePasswordRequest;
import com.g96.base.dto.UserDTO;
import com.g96.base.enums.Gender;
import com.g96.base.mapper.UserMapper;
import com.g96.base.model.RestResponse;
import com.g96.base.model.User;
import com.g96.base.service.Impl.UserService;

@RestController
@RequestMapping("/api/users")
public class UserController {

	private final UserService userService;
	private final JwtDecoder jwtDecoder;
	private final UserMapper userMapper;
	private final BanRepository banRepository;

	public UserController(UserService userService, JwtDecoder jwtDecoder, UserMapper userMapper,
			BanRepository banRepository) {
		this.userService = userService;
		this.jwtDecoder = jwtDecoder;
		this.userMapper = userMapper;
		this.banRepository = banRepository;
	}

	@GetMapping("")
	public ResponseEntity<?> getUsers() {
		return ResponseEntity.ok(userService.getAllUsers());
	}

	@GetMapping("/{id}")
	public ResponseEntity<?> getUserById(@PathVariable int id) {
		User user = userService.getUserById(id);

		if (user == null) {
			return ResponseEntity.notFound().build();
		}
		return ResponseEntity.ok(user);
	}

	@GetMapping("/dto/{id}")
	public ResponseEntity<UserDTO> getUserByIdd(@PathVariable Long id) {
		UserDTO userDTO = userService.getUserByIdd(id);
		return ResponseEntity.ok(userDTO);
	}

	@GetMapping("/context")
	public ResponseEntity<?> getMethodName() {
		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

		return ResponseEntity.ok(authentication.getPrincipal());
	}

	@PutMapping("/{id}/profile")
	public ResponseEntity<UserDTO> updateProfile(
			@PathVariable Long id,
			@RequestParam(value = "name", required = false) String name,
			@RequestParam(value = "avatar", required = false) MultipartFile avatar) {
		try {
			UserDTO updatedUser = userService.updateProfile(id, name, avatar);
			return ResponseEntity.ok(updatedUser);
		} catch (Exception e) {
			return ResponseEntity.badRequest().build();
		}
	}

	@PutMapping("/{id}/info")
	public ResponseEntity<UserDTO> updateUserInfo(
			@PathVariable Long id,
			@RequestParam(value = "name", required = false) String name,
			@RequestParam(value = "phoneNumber", required = false) String phoneNumber,
			@RequestParam(value = "dateOfBirth", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateOfBirth,
			@RequestParam(value = "gender", required = false) Gender gender,
			@RequestParam(value = "identityCard", required = false) String identityCard,
			@RequestParam(value = "identityCardIssueDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate identityCardIssueDate,
			@RequestParam(value = "identityCardIssuePlace", required = false) String identityCardIssuePlace,

			@RequestParam(value = "identityCardFrontImage", required = false) MultipartFile identityCardFrontImage,
			@RequestParam(value = "identityCardBackImage", required = false) MultipartFile identityCardBackImage,
			@RequestParam(value = "studentCardImage", required = false) MultipartFile studentCardImage,
			@RequestParam(value = "bankName", required = false) String bankName,
			@RequestParam(value = "bankAccountNumber", required = false) String bankAccountNumber,
			@RequestParam(value = "bankAccountOwnerName", required = false) String bankAccountOwnerName) {
		try {
			UserDTO updatedUser = userService.updateUserInfo(
					id,
					name,
					phoneNumber,
					dateOfBirth,
					gender,
					identityCard,
					identityCardIssueDate,
					identityCardIssuePlace,
					identityCardFrontImage,
					identityCardBackImage,
					studentCardImage,
					bankName,
					bankAccountNumber,
					bankAccountOwnerName);
			return ResponseEntity.ok(updatedUser);
		} catch (Exception e) {
			return ResponseEntity.badRequest().build();
		}
	}

	@GetMapping("/{id}/info")
	public ResponseEntity<RestResponse<UserDTO>> getUserInfo(@PathVariable Long id) {
		try {
			// Lấy user từ database
			User user = userService.getUserById(id.intValue());

			if (user == null) {
				RestResponse<UserDTO> response = new RestResponse<>();
				response.setCode(HttpStatus.NOT_FOUND.value());
				response.setMessage("User not found");
				return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
			}

			// Convert to DTO
			UserDTO userDTO = userMapper.toDTO(user);

			RestResponse<UserDTO> response = new RestResponse<>();
			response.setCode(HttpStatus.OK.value());
			response.setMessage("Get user info success");
			response.setData(userDTO);

			return ResponseEntity.ok(response);
		} catch (Exception e) {
			RestResponse<UserDTO> response = new RestResponse<>();
			response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
			response.setMessage("Error fetching user info: " + e.getMessage());

			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
		}
	}

	@PutMapping("/{id}/change-password")
	public ResponseEntity<RestResponse<Object>> changePassword(
			@PathVariable Long id,
			@RequestBody ChangePasswordRequest request) {

		try {
			if (request.getCurrentPassword() == null || request.getCurrentPassword().isEmpty()) {
				return ResponseEntity.ok(new RestResponse<>(400, "Vui lòng nhập mật khẩu hiện tại", null));
			}

			if (request.getNewPassword() == null || request.getNewPassword().length() < 6) {
				return ResponseEntity.ok(new RestResponse<>(400, "Mật khẩu mới phải có ít nhất 6 ký tự", null));
			}

			userService.updatePassword(id, request.getCurrentPassword(), request.getNewPassword());

			return ResponseEntity.ok(new RestResponse<>(200, "Đổi mật khẩu thành công", null));
		} catch (RuntimeException ex) {
			return ResponseEntity.ok(new RestResponse<>(400, ex.getMessage(), null));
		} catch (Exception e) {
			return ResponseEntity.ok(new RestResponse<>(500, "Lỗi hệ thống khi đổi mật khẩu", null));
		}
	}

	@GetMapping("/me")
	public ResponseEntity<RestResponse<UserDTO>> getCurrentUser(@RequestHeader("Authorization") String token) {
		try {
			if (token == null || token.isBlank()) {
				RestResponse<UserDTO> response = new RestResponse<>();
				response.setCode(HttpStatus.UNAUTHORIZED.value());
				response.setMessage("Authorization header is required");
				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
			}

			// Remove "Bearer " prefix if present
			if (token.startsWith("Bearer ")) {
				token = token.substring(7);
			}

			// Decode JWT token to get user email
			Jwt jwt = jwtDecoder.decode(token);
			String userEmail = jwt.getSubject();

			if (userEmail == null || userEmail.isBlank()) {
				RestResponse<UserDTO> response = new RestResponse<>();
				response.setCode(HttpStatus.UNAUTHORIZED.value());
				response.setMessage("Invalid token: no user information found");
				return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
			}

			// Get user from database
			var user = userService.getUserByEmail(userEmail);

			// Convert user to DTO
			UserDTO userDTO = userMapper.toDTO(user);

			RestResponse<UserDTO> response = new RestResponse<>();
			response.setCode(HttpStatus.OK.value());
			response.setMessage("Get current user success");
			response.setData(userDTO);

			return ResponseEntity.status(HttpStatus.OK).body(response);
		} catch (Exception e) {
			RestResponse<UserDTO> response = new RestResponse<>();
			response.setCode(HttpStatus.UNAUTHORIZED.value());
			response.setMessage("Invalid or expired token: " + e.getMessage());

			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
		}
	}

	/**
	 * Tìm kiếm người dùng theo từ khóa (tên hoặc email)
	 * 
	 * @param keyword      Từ khóa tìm kiếm
	 * @param tournamentId ID giải đấu (optional - để lọc những người đã đăng ký)
	 * @return Danh sách người dùng
	 */
	@GetMapping("/search/simple")
	public ResponseEntity<RestResponse<java.util.List<com.g96.base.dto.UserSearchDTO>>> searchUsersSimple(
			@RequestParam String keyword,
			@RequestParam(required = false) Long tournamentId) {
		try {
			java.util.List<com.g96.base.dto.UserSearchDTO> users = userService.searchUsers(keyword, tournamentId);
			RestResponse<java.util.List<com.g96.base.dto.UserSearchDTO>> response = new RestResponse<>();
			response.setCode(HttpStatus.OK.value());
			response.setMessage("Users found successfully");
			response.setData(users);
			return ResponseEntity.ok(response);
		} catch (Exception e) {
			RestResponse<java.util.List<com.g96.base.dto.UserSearchDTO>> response = new RestResponse<>();
			response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
			response.setMessage("Error searching users: " + e.getMessage());
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
		}
	}

	@GetMapping("/role/{roleId}")
	public ResponseEntity<?> getUsersByRoleId(@PathVariable Long roleId) {
		try {
			if (roleId == null || roleId <= 0) {
				return ResponseEntity.badRequest()
						.body("Role ID không hợp lệ");
			}

			List<UserDTO> users = userService.getUsersByRoleId(roleId);

			if (users.isEmpty()) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND)
						.body("Không tìm thấy user nào với roleId = " + roleId);
			}

			return ResponseEntity.ok(users);

		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Lỗi hệ thống: " + e.getMessage());
		}
	}

	@GetMapping("/role/{roleId}/paged")
	public ResponseEntity<?> getUsersByRoleIdPaged(
			@PathVariable Long roleId,
			@PageableDefault(size = 20) Pageable pageable) {
		try {
			if (roleId == null || roleId <= 0) {
				return ResponseEntity.badRequest()
						.body(Map.of("error", "Role ID không hợp lệ"));
			}
			Page<UserDTO> page = userService.getUsersByRoleIdPaged(roleId, pageable);
			return ResponseEntity.ok(page);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body(Map.of("error", "Lỗi hệ thống: " + e.getMessage()));
		}
	}

	@PutMapping("/{userId}/active")
	public ResponseEntity<?> toggleUserStatus(
			@PathVariable Long userId,
			@Valid @RequestBody ToggleUserStatusRequestDTO request) {

		try {
			userService.toggleUserStatus(userId, request.isAccountNonLocked());

			String message = request.isAccountNonLocked()
					? "Đã kích hoạt tài khoản thành công!"
					: "Đã vô hiệu hóa tài khoản thành công!";

			return ResponseEntity.ok("Thay đổi thành công");
		} catch (Exception e) {
			return ResponseEntity.badRequest().build();
		}
	}

	@GetMapping("/{id}/ban-status")
	public ResponseEntity<RestResponse<Map<String, Object>>> getUserBanStatus(@PathVariable Long id) {
		try {
			User user = userService.getUserById(id.intValue());

			if (user == null) {
				RestResponse<Map<String, Object>> response = new RestResponse<>();
				response.setCode(HttpStatus.NOT_FOUND.value());
				response.setMessage("User not found");
				return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
			}

			// Tìm ban APPROVED còn hiệu lực
			Optional<Ban> activeBan = banRepository.findActiveBanByUser(user, LocalDateTime.now());

			Map<String, Object> banInfo = new java.util.HashMap<>();

			if (activeBan.isPresent()) {
				Ban ban = activeBan.get();
				banInfo.put("status", ban.getStatus().name());
				// description và evidenceUrl đã chuyển sang Report table
				banInfo.put("createdDate", ban.getCreatedDate());
				banInfo.put("expireDate", ban.getExpireDate());
				banInfo.put("scope", ban.getScope().name());
				// Các field cũ đã bị xóa: description, evidenceUrl, banDurationText
			} else {
				// Không bị ban
				banInfo.put("status", "NORMAL");
			}

			RestResponse<Map<String, Object>> response = new RestResponse<>();
			response.setCode(HttpStatus.OK.value());
			response.setMessage("Get ban status success");
			response.setData(banInfo);

			return ResponseEntity.ok(response);
		} catch (Exception e) {
			RestResponse<Map<String, Object>> response = new RestResponse<>();
			response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
			response.setMessage("Error fetching ban status: " + e.getMessage());
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
		}
	}

	/**
	 * Search users by email for manual ban
	 */
	@GetMapping("/search")
	public ResponseEntity<List<com.g96.base.dto.UserSearchDTO>> searchUsersByEmail(
			@RequestParam("email") String email,
			Authentication authentication) {
		try {
			// Validate authentication
			if (authentication == null) {
				throw new RuntimeException("Authentication required");
			}

			List<com.g96.base.dto.UserSearchDTO> users = userService.searchUsersByEmail(email);
			return ResponseEntity.ok(users);
		} catch (Exception e) {
			return ResponseEntity.badRequest().build();
		}
	}

	@GetMapping("/check-unique")
	public ResponseEntity<RestResponse<Map<String, Boolean>>> checkUnique(
			@RequestParam(required = false) String email,
			@RequestParam(required = false) String phoneNumber,
			@RequestParam(required = false) String identityCard,
			@RequestParam(required = false) Long excludeUserId) {
		try {
			Map<String, Boolean> result = new java.util.HashMap<>();

			if (email != null && !email.trim().isEmpty()) {
				boolean exists = userService.existsByEmail(email);
				// Nếu có excludeUserId, kiểm tra xem email có thuộc user đó không
				if (exists && excludeUserId != null) {
					User user = userService.getUserById(excludeUserId.intValue());
					exists = user == null || !email.equals(user.getEmail());
				}
				result.put("emailExists", exists);
			}

			if (phoneNumber != null && !phoneNumber.trim().isEmpty()) {
				boolean exists = userService.existsByPhoneNumber(phoneNumber);
				if (exists && excludeUserId != null) {
					User user = userService.getUserById(excludeUserId.intValue());
					exists = user == null || !phoneNumber.equals(user.getPhoneNumber());
				}
				result.put("phoneNumberExists", exists);
			}

			if (identityCard != null && !identityCard.trim().isEmpty()) {
				boolean exists = userService.existsByIdentityCard(identityCard);
				if (exists && excludeUserId != null) {
					User user = userService.getUserById(excludeUserId.intValue());
					exists = user == null || !identityCard.equals(user.getIdentityCard());
				}
				result.put("identityCardExists", exists);
			}

			RestResponse<Map<String, Boolean>> response = new RestResponse<>();
			response.setCode(HttpStatus.OK.value());
			response.setMessage("Check unique success");
			response.setData(result);

			return ResponseEntity.ok(response);
		} catch (Exception e) {
			RestResponse<Map<String, Boolean>> response = new RestResponse<>();
			response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
			response.setMessage("Error checking unique: " + e.getMessage());
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
		}
	}
}
