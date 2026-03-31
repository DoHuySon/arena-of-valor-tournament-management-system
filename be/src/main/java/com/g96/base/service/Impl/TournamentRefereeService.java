package com.g96.base.service.Impl;

import java.security.SecureRandom;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.tournament.referee.TournamentRefereeDTO;
import com.g96.base.dto.tournament.referee.RefereeAssignedMatchDTO;
import com.g96.base.enums.TournamentRefereeStatus;
import com.g96.base.model.Match;
import com.g96.base.model.Role;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentReferee;
import com.g96.base.model.User;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.MatchScheduleRepository;
import com.g96.base.repository.RoleRepository;
import com.g96.base.repository.TournamentRefereeRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IMailService;
import com.g96.base.service.ITournamentRefereeService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TournamentRefereeService implements ITournamentRefereeService {

    private final TournamentRefereeRepository tournamentRefereeRepository;
    private final TournamentRepository tournamentRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final MatchScheduleRepository matchScheduleRepository;
    private final MatchRepository matchRepository;
    private final PasswordEncoder passwordEncoder;
    private final IMailService mailService;
    private final RedisService redisService;

    @Value("${app.domain}")
    private String frontendBaseUrl;

    private static final String CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%";
    private static final SecureRandom RANDOM = new SecureRandom();

    @Override
    public List<TournamentRefereeDTO> getTournamentReferees(Long tournamentId, Long userId, String userRole) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new IllegalArgumentException("Tournament not found"));

        // Admin có quyền xem tất cả, Tournament Leader chỉ xem của mình
        if (!"ADMIN".equals(userRole) && tournament.getCreatedBy().getId() != userId) {
            throw new IllegalArgumentException("You don't have permission to view referees of this tournament");
        }

        List<TournamentReferee> referees = tournamentRefereeRepository.findByTournamentId(tournamentId);

        return referees.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public TournamentRefereeDTO addTournamentReferee(Long tournamentId, String email, Long creatorUserId, String userRole) {
        // Validate email
        if (email == null || email.trim().isEmpty()) {
            throw new IllegalArgumentException("Email is required");
        }

        email = email.trim().toLowerCase();

        // Validate tournament
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new IllegalArgumentException("Tournament not found"));

        // Kiểm tra trạng thái giải đấu - không cho phép chỉnh sửa trọng tài nếu giải đã FINISHED hoặc CANCELLED
        if (tournament.getStatus() == com.g96.base.enums.TournamentStatus.FINISHED) {
            throw new IllegalArgumentException("Không thể thêm trọng tài vào giải đấu đã kết thúc");
        }
        if (tournament.getStatus() == com.g96.base.enums.TournamentStatus.CANCELLED) {
            throw new IllegalArgumentException("Không thể thêm trọng tài vào giải đấu đã bị hủy");
        }

        // Admin có quyền thêm referee vào tất cả tournament, Tournament Leader chỉ thêm vào tournament của mình
        if (!"ADMIN".equals(userRole) && tournament.getCreatedBy().getId() != creatorUserId) {
            throw new IllegalArgumentException("You don't have permission to add referees to this tournament");
        }

        // Check if user already exists
        User user = userRepository.findByEmail(email);
        
        if (user != null) {
            // User exists - check if already a referee in this tournament
            boolean alreadyReferee = tournamentRefereeRepository.existsByTournamentIdAndUserId(tournamentId, user.getId());
            if (alreadyReferee) {
                throw new IllegalArgumentException("Trọng tài này đã được thêm vào giải đấu rồi");
            }

            // Check if user has REFEREE role
            if (user.getRole() == null || !"REFEREE".equals(user.getRole().getName())) {
                throw new IllegalArgumentException("This user does not have referee role");
            }
            
            // Check if referee is already ACTIVE in another tournament
            tournamentRefereeRepository.findActiveRefereeInOtherTournament(user.getId(), tournamentId)
                .ifPresent(activeReferee -> {
                    throw new IllegalArgumentException(
                        "Trọng tài này đang được phân công ở giải đấu '" + 
                        activeReferee.getTournament().getTitle() + "'."
                    );
                });

            // Add existing user as tournament referee
            TournamentReferee tournamentReferee = TournamentReferee.builder()
                    .user(user)
                    .tournament(tournament)
                    .status(user.isEnabled() ? TournamentRefereeStatus.ACTIVE : TournamentRefereeStatus.INACTIVE)
                    .build();

            tournamentReferee = tournamentRefereeRepository.save(tournamentReferee);
            return convertToDTO(tournamentReferee);
        }

        // User doesn't exist - create new user with REFEREE role
        Role refereeRole = roleRepository.findById(4L)
                .orElseThrow(() -> new RuntimeException("REFEREE role not found"));

        // KHÔNG tạo password tạm thời - referee sẽ tạo password sau khi xác thực email
        User newUser = User.builder()
                .email(email)
                .name(email.split("@")[0]) // Use email prefix as default name
                .password(null) // Password sẽ được set sau khi referee xác thực email
                .role(refereeRole)
                .isEnabled(false) // Will be enabled after email verification
                .build();

        newUser = userRepository.save(newUser);

        // Tạo TournamentReferee ngay với status INACTIVE
        TournamentReferee tournamentReferee = TournamentReferee.builder()
                .user(newUser)
                .tournament(tournament)
                .status(TournamentRefereeStatus.INACTIVE) // INACTIVE khi mới tạo
                .build();

        tournamentReferee = tournamentRefereeRepository.save(tournamentReferee);

        // Send verification email (không gửi password)
        sendRefereeVerificationEmail(newUser, tournament.getTitle(), tournament.getId());

        return convertToDTO(tournamentReferee);
    }

    private void sendRefereeVerificationEmail(User user, String tournamentTitle, Long tournamentId) {
        String token = generateEmailVerificationToken(user.getEmail());
        String[] to = new String[] { user.getEmail() };
        String subject = "[Arenium] Mời làm Trọng tài giải đấu \"" + tournamentTitle + "\"";

        Map<String, Object> templateModel = Map.of(
                "name", user.getName(),
                "email", user.getEmail(),
                "tournamentTitle", tournamentTitle,
                "verifyUrl", frontendBaseUrl + "/verify-email?token=" + token,
                "frontendBaseUrl", frontendBaseUrl,
                "year", java.time.Year.now().getValue());

        mailService.sendTemplateEmail(to, subject, "email/referee-invitation", templateModel, null);
    }

    private String generateEmailVerificationToken(String email) {
        String token = UUID.randomUUID().toString();
        redisService.deleteVerificationTokenByEmail(email);
        redisService.storeEmailVerificationToken(token, email);
        return token;
    }

    private String generateRandomPassword(int length) {
        StringBuilder password = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            password.append(CHARACTERS.charAt(RANDOM.nextInt(CHARACTERS.length())));
        }
        return password.toString();
    }

    private TournamentRefereeDTO convertToDTO(TournamentReferee referee) {
        User user = referee.getUser();
        Tournament tournament = referee.getTournament();

        // Đếm TỔNG số trận được phân công cho tournament_referee này (kể cả đã và chưa diễn ra)
        Integer totalMatches = matchRepository.countByTournamentRefereeId(referee.getId());

        return TournamentRefereeDTO.builder()
                .id(referee.getId())
                .userId(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .phoneNumber(referee.getPhoneNumber())
                .status(referee.getStatus())
                .tournamentId(tournament.getId())
                .tournamentTitle(tournament.getTitle())
                .totalMatches(totalMatches)
                .build();
    }

    /**
     * Lấy TẤT CẢ các trận được phân công cho referee (kể cả đã và chưa diễn ra)
     * Dùng để hiển thị cho người dùng khi ấn "Vô hiệu hóa"
     * @param tournamentRefereeId là tournament_referee_id (không phải user_id)
     */
    public List<RefereeAssignedMatchDTO> getActiveMatchesByReferee(Long tournamentRefereeId) {
        List<Match> matches = matchRepository.findAllMatchesByTournamentRefereeId(tournamentRefereeId);
        return matches.stream()
                .map(this::convertMatchToDTO)
                .collect(Collectors.toList());
    }

    private RefereeAssignedMatchDTO convertMatchToDTO(Match match) {
        return RefereeAssignedMatchDTO.builder()
                .id(match.getId())
                .matchOrder(match.getMatchOrder())
                .roundName(match.getBracketRound().getName())
                .roundNumber(match.getBracketRound().getRoundNumber())
                .tournamentTitle(match.getBracketRound().getBracketVersion().getBracket().getTournament().getTitle())
                .teamA(match.getTeamA() != null ? RefereeAssignedMatchDTO.TeamInfo.builder()
                        .id(match.getTeamA().getId())
                        .name(match.getTeamA().getTeamName())
                        .logoUrl(match.getTeamA().getTeamLogoUrl())
                        .build() : null)
                .teamB(match.getTeamB() != null ? RefereeAssignedMatchDTO.TeamInfo.builder()
                        .id(match.getTeamB().getId())
                        .name(match.getTeamB().getTeamName())
                        .logoUrl(match.getTeamB().getTeamLogoUrl())
                        .build() : null)
                .winner(match.getWinner() != null ? RefereeAssignedMatchDTO.TeamInfo.builder()
                        .id(match.getWinner().getId())
                        .name(match.getWinner().getTeamName())
                        .logoUrl(match.getWinner().getTeamLogoUrl())
                        .build() : null)
                .hasWinner(match.getWinner() != null)
                .build();
    }

    /**
     * Disable referee khỏi tournament và xóa khỏi các match chưa diễn ra
     * CHỈ xóa referee khỏi matches chưa có winner (chưa diễn ra)
     * GIỮ NGUYÊN referee cho matches đã có winner (đã diễn ra)
     * @param tournamentId ID của giải đấu
     * @param tournamentRefereeId ID của TournamentReferee (tournament_referee_id)
     * @param creatorUserId ID của người tạo giải đấu (để check quyền)
     */
    @Transactional
    public void removeRefereeFromTournament(Long tournamentId, Long tournamentRefereeId, Long creatorUserId, String userRole) {
        // Kiểm tra quyền - Admin có quyền thao tác với tất cả tournament
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new IllegalArgumentException("Tournament not found"));
        
        // Kiểm tra trạng thái giải đấu - không cho phép chỉnh sửa trọng tài nếu giải đã FINISHED hoặc CANCELLED
        if (tournament.getStatus() == com.g96.base.enums.TournamentStatus.FINISHED) {
            throw new IllegalArgumentException("Không thể vô hiệu hóa trọng tài trong giải đấu đã kết thúc");
        }
        if (tournament.getStatus() == com.g96.base.enums.TournamentStatus.CANCELLED) {
            throw new IllegalArgumentException("Không thể vô hiệu hóa trọng tài trong giải đấu đã bị hủy");
        }
        
        if (!"ADMIN".equals(userRole) && tournament.getCreatedBy().getId() != creatorUserId) {
            throw new IllegalArgumentException("You don't have permission to disable referees from this tournament");
        }

        // Tìm TournamentReferee theo ID
        TournamentReferee referee = tournamentRefereeRepository.findById(tournamentRefereeId)
                .orElseThrow(() -> new IllegalArgumentException("Referee not found in this tournament"));
        
        // Kiểm tra referee có thuộc tournament này không
        if (!referee.getTournament().getId().equals(tournamentId)) {
            throw new IllegalArgumentException("Referee does not belong to this tournament");
        }

        // Lấy các trận CHƯA diễn ra theo tournament_referee.id (không phải user.id)
        List<Match> upcomingMatches = matchRepository.findActiveMatchesByTournamentRefereeId(tournamentRefereeId);
        
        // CHỈ xóa referee khỏi các trận CHƯA diễn ra (set referee = null)
        // Các trận đã có winner (đã diễn ra) sẽ GIỮ NGUYÊN referee để lưu lịch sử
        upcomingMatches.forEach(match -> {
            match.setReferee(null);
        });

        // Cập nhật trạng thái referee thành DISABLED
        referee.setStatus(TournamentRefereeStatus.DISABLED);
        tournamentRefereeRepository.save(referee);
    }

    /**
     * Disable tất cả referees khi tournament finished
     */
    @Transactional
    public void disableRefereesOnTournamentFinish(Long tournamentId) {
        List<TournamentReferee> referees = tournamentRefereeRepository.findByTournamentId(tournamentId);
        
        referees.forEach(referee -> {
            if (referee.getStatus() == TournamentRefereeStatus.ACTIVE) {
                referee.setStatus(TournamentRefereeStatus.DISABLED);
            }
        });
        
        tournamentRefereeRepository.saveAll(referees);
    }

    /**
     * Kích hoạt lại referee đã bị vô hiệu hóa
     * @param tournamentId ID của giải đấu
     * @param tournamentRefereeId ID của TournamentReferee
     * @param creatorUserId ID của người tạo giải đấu (để check quyền)
     */
    @Transactional
    public void reactivateReferee(Long tournamentId, Long tournamentRefereeId, Long creatorUserId, String userRole) {
        // Kiểm tra quyền - Admin có quyền thao tác với tất cả tournament
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new IllegalArgumentException("Tournament not found"));
        
        // Kiểm tra trạng thái giải đấu - không cho phép chỉnh sửa trọng tài nếu giải đã FINISHED hoặc CANCELLED
        if (tournament.getStatus() == com.g96.base.enums.TournamentStatus.FINISHED) {
            throw new IllegalArgumentException("Không thể kích hoạt lại trọng tài trong giải đấu đã kết thúc");
        }
        if (tournament.getStatus() == com.g96.base.enums.TournamentStatus.CANCELLED) {
            throw new IllegalArgumentException("Không thể kích hoạt lại trọng tài trong giải đấu đã bị hủy");
        }
        
        if (!"ADMIN".equals(userRole) && tournament.getCreatedBy().getId() != creatorUserId) {
            throw new IllegalArgumentException("You don't have permission to reactivate referees in this tournament");
        }

        // Tìm TournamentReferee theo ID
        TournamentReferee referee = tournamentRefereeRepository.findById(tournamentRefereeId)
                .orElseThrow(() -> new IllegalArgumentException("Referee not found in this tournament"));
        
        // Kiểm tra referee có thuộc tournament này không
        if (!referee.getTournament().getId().equals(tournamentId)) {
            throw new IllegalArgumentException("Referee does not belong to this tournament");
        }

        // Kiểm tra user có enabled không
        if (!referee.getUser().isEnabled()) {
            throw new IllegalArgumentException("Cannot reactivate referee. User account is not enabled yet.");
        }

        // Cập nhật trạng thái referee thành ACTIVE
        referee.setStatus(TournamentRefereeStatus.ACTIVE);
        tournamentRefereeRepository.save(referee);
    }
    
    @Override
    @Transactional
    public void cloneRefereeWithDisabledStatus(Long tournamentId, String email) {
        System.out.println("Attempting to clone referee: " + email + " for tournament: " + tournamentId);
        
        // Validate email
        if (email == null || email.trim().isEmpty()) {
            System.out.println("Skipping empty email");
            return; // Skip invalid emails during cloning
        }
        
        email = email.trim().toLowerCase();
        
        // Validate tournament
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new IllegalArgumentException("Tournament not found"));
        
        // Check if user exists
        User user = userRepository.findByEmail(email);
        
        if (user != null) {
            System.out.println("Found user: " + user.getEmail() + " with role: " + user.getRole().getName());
            
            // User exists - check if already a referee in this tournament
            boolean alreadyReferee = tournamentRefereeRepository.existsByTournamentIdAndUserId(tournamentId, user.getId());
            if (alreadyReferee) {
                System.out.println("User is already a referee in this tournament, skipping");
                return; // Skip if already exists
            }
            
            // Check if user has REFEREE role
            if (user.getRole() != null && "REFEREE".equals(user.getRole().getName())) {
                // Add existing user as tournament referee with DISABLED status
                TournamentReferee tournamentReferee = TournamentReferee.builder()
                        .user(user)
                        .tournament(tournament)
                        .status(TournamentRefereeStatus.DISABLED) // Always DISABLED for cloned referees
                        .build();
                
                TournamentReferee saved = tournamentRefereeRepository.save(tournamentReferee);
                System.out.println("Successfully cloned referee with ID: " + saved.getId() + " and status: " + saved.getStatus());
            } else {
                System.out.println("User does not have REFEREE role, skipping");
            }
        } else {
            System.out.println("User with email " + email + " not found, skipping");
        }
        // If user doesn't exist or doesn't have REFEREE role, skip silently during cloning
    }
}
