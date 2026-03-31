package com.g96.base.service.Impl;

import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.EligibleResponse;
import com.g96.base.dto.TeamEligibilityReviewDTO;
import com.g96.base.dto.TeamEligibilityReviewDTO.MemberEligibilityDTO;
import com.g96.base.enums.Gender;
import com.g96.base.enums.IneligibleReason;
import com.g96.base.enums.RuleType;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Ban.BanStatus;
import com.g96.base.model.Team;
import com.g96.base.model.TeamMember;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentInvitation;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegistration.RegistrationStatus;
import com.g96.base.model.TournamentRoster;
import com.g96.base.model.TournamentRule;
import com.g96.base.model.User;
import com.g96.base.repository.BanRepository;
import com.g96.base.repository.TeamMemberRepository;
import com.g96.base.repository.TeamRepository;
import com.g96.base.repository.TournamentInvitationRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.repository.TournamentRuleRepository;
import com.g96.base.repository.TournamentWaitingListRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IEligibilityService;

@Service
public class EligibilityService implements IEligibilityService {

        private final TournamentWaitingListRepository tournamentWaitingListRepository;
        private final BanRepository banRepository;
        private final TournamentRegistrationRepository tournamentRegistrationRepository;
        private final TeamMemberRepository teamMemberRepository;
        private final TeamRepository teamRepository;
        private final TournamentRepository tournamentRepository;
        private final TournamentRosterRepository tournamentRosterRepository;
        private final TournamentRuleRepository tournamentRuleRepository;
        private final UserRepository userRepository;
        private final TournamentInvitationRepository tournamentInvitationRepository;

        public EligibilityService(TournamentWaitingListRepository tournamentWaitingListRepository,
                        BanRepository banRepository, TournamentRegistrationRepository tournamentRegistrationRepository,
                        TeamMemberRepository teamMemberRepository, TeamRepository teamRepository,
                        TournamentRepository tournamentRepository,
                        TournamentRosterRepository tournamentRosterRepository,
                        TournamentRuleRepository tournamentRuleRepository,
                        UserRepository userRepository,
                        TournamentInvitationRepository tournamentInvitationRepository) {
                this.tournamentWaitingListRepository = tournamentWaitingListRepository;
                this.banRepository = banRepository;
                this.tournamentRegistrationRepository = tournamentRegistrationRepository;
                this.teamMemberRepository = teamMemberRepository;
                this.teamRepository = teamRepository;
                this.tournamentRepository = tournamentRepository;
                this.tournamentRosterRepository = tournamentRosterRepository;
                this.tournamentRuleRepository = tournamentRuleRepository;
                this.userRepository = userRepository;
                this.tournamentInvitationRepository = tournamentInvitationRepository;
        }

        @Override
        public EligibleResponse checkUserEligibility(Long userId, Long tournamentId) {
                EligibleResponse response = new EligibleResponse();
                response.setEligible(true);
                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new NotFoundException("Không tìm thấy người chơi"));
                tournamentRepository.findById(tournamentId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Không tìm thấy giải đấu"));

                String message = validateTournamentRules(user, tournamentId);
                if (message != null) {
                        response.setEligible(false);
                        response.setIneligibleReason(IneligibleReason.OTHER);
                        response.setDetailMessage(message);
                        return response;
                }
                boolean isConfirmed = tournamentRegistrationRepository
                                .isUserConfirmedInTournament(tournamentId, userId);

                boolean isPending = tournamentRegistrationRepository
                                .isUserPendingInTournament(tournamentId, userId);

                if (isConfirmed || isPending) {
                        response.setEligible(false);
                        response.setIneligibleReason(IneligibleReason.ALREADY_IN_A_TEAM);
                        response.setDetailMessage("Bạn đã tham gia giải đấu này với đội");
                        return response;
                }

                boolean isInWaitingList = tournamentWaitingListRepository
                                .existsByTournamentIdAndUserId(tournamentId, userId);
                if (isInWaitingList) {
                        response.setEligible(false);
                        response.setIneligibleReason(IneligibleReason.ALREADY_JOINED_AS_INDIVIDUAL);
                        response.setDetailMessage("Bạn đã tham gia danh sách chờ cá nhân của giải đấu này");
                        return response;
                }

                response.setDetailMessage("Đủ điều kiện tham gia");
                return response;
        }

        @Override
        public EligibleResponse checkUserEligibilityForTeam(Long userId, Long tournamentId) {
                EligibleResponse response = new EligibleResponse();
                response.setEligible(true);
                StringBuilder warnings = new StringBuilder();

                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new NotFoundException("Không tìm thấy người chơi"));
                Tournament tournament = tournamentRepository.findById(tournamentId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Không tìm thấy giải đấu với id"));

                String ruleViolation = validateTournamentRules(user, tournamentId);
                if (ruleViolation != null) {
                        response.setEligible(false);
                        response.setIneligibleReason(IneligibleReason.OTHER);
                        response.setDetailMessage(ruleViolation);
                        return response;
                }

                boolean isConfirmed = tournamentRegistrationRepository
                                .isUserConfirmedInTournament(tournamentId, userId);

                if (isConfirmed) {
                        response.setEligible(false);
                        response.setIneligibleReason(IneligibleReason.ALREADY_IN_A_TEAM);
                        response.setDetailMessage("Thành viên đã tham gia giải đấu này với đội khác");
                        return response;
                }

                boolean isPending = tournamentRegistrationRepository
                                .isUserPendingInTournament(tournamentId, userId);
                if (isPending) {
                        response.setEligible(false);
                        response.setIneligibleReason(IneligibleReason.ALREADY_IN_A_TEAM);
                        response.setDetailMessage("Thành viên đang có đơn đăng ký chưa hoàn tất với đội khác.");
                        return response;
                }

                List<TournamentRoster> conflictingRosters = tournamentRosterRepository.findConflictingRostersByUser(
                                user, tournamentId, tournament.getOngoingStartDate(), tournament.getEndDate());

                if (!conflictingRosters.isEmpty()) {
                        String conflictingTournaments = conflictingRosters.stream()
                                        .map(roster -> roster.getTournamentRegistration().getTournament().getTitle())
                                        .distinct()
                                        .collect(Collectors.joining(", "));

                        warnings.append("Thành viên đã đăng ký giải trùng lịch: ").append(conflictingTournaments);
                }

                response.setDetailMessage(warnings.length() > 0 ? warnings.toString() : "Đủ điều kiện tham gia");
                return response;
        }

        @Override
        public EligibleResponse checkUserEligibilityExcludingCurrentTeam(Long userId, Long tournamentId,
                        Long currentTeamId) {
                EligibleResponse response = new EligibleResponse();
                response.setEligible(true);
                StringBuilder warnings = new StringBuilder();

                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new NotFoundException("Không tìm thấy người chơi"));
                Tournament tournament = tournamentRepository.findById(tournamentId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Không tìm thấy giải đấu"));

                // ✅ Kiểm tra tournament rules (gender, age, ban)
                String ruleViolation = validateTournamentRules(user, tournamentId);
                if (ruleViolation != null) {
                        response.setEligible(false);
                        response.setIneligibleReason(IneligibleReason.OTHER);
                        response.setDetailMessage(ruleViolation);
                        return response;
                }

                // ❌ CHẶN: User đã có registration CONFIRMED với team khác (loại trừ team hiện
                // tại)
                boolean isConfirmed = tournamentRegistrationRepository
                                .isUserConfirmedInTournamentExcludingTeam(userId, tournamentId, currentTeamId);

                if (isConfirmed) {
                        response.setEligible(false);
                        response.setIneligibleReason(IneligibleReason.ALREADY_IN_A_TEAM);
                        response.setDetailMessage("Thành viên đã tham gia giải đấu này với một đội khác");
                        return response;
                }

                boolean isPending = tournamentRegistrationRepository
                                .isUserPendingInTournamentExcludingTeam(userId, tournamentId, currentTeamId);
                if (isPending) {
                        response.setEligible(false);
                        response.setIneligibleReason(IneligibleReason.ALREADY_IN_A_TEAM);
                        response.setDetailMessage("Thành viên đang có đơn đăng ký chưa hoàn tất với đội khác.");
                        return response;
                }

                // ⚠️ WARNING: Trùng lịch với giải khác (không chặn, chỉ thông báo)
                if (tournamentRosterRepository.hasConflictingRosters(user, tournamentId,
                                tournament.getOngoingStartDate(), tournament.getEndDate())) {
                        warnings.append("Thành viên đã đăng ký giải trùng thời gian thi đấu");
                }

                response.setDetailMessage(warnings.length() > 0 ? warnings.toString() : "Đủ điều kiện tham gia");
                return response;
        }

        @Override
        @Transactional(readOnly = true)
        public TeamEligibilityReviewDTO checkTeamEligibilityForTournament(Long teamId, Long tournamentId) {

                Team team = teamRepository.findById(teamId)
                                .orElseThrow(() -> new NotFoundException("Team not found with id: " + teamId));
                Tournament tournament = tournamentRepository.findById(tournamentId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Tournament not found with id: " + tournamentId));

                List<TournamentRegistration> registrations = tournamentRegistrationRepository
                                .findByTournamentIdAndTeamIdAndStatusIn(tournamentId, teamId,
                                                List.of(RegistrationStatus.PENDING));

                // Kiểm tra list có rỗng không
                if (registrations == null || registrations.isEmpty()) {
                        throw new NotFoundException("Registration not found for team " + teamId
                                        + " in tournament " + tournamentId);
                }

                TournamentRegistration registration = registrations.get(0);

                // ⭐ Lấy danh sách accepted invitations thay vì active members
                List<TournamentInvitation> acceptedInvitations = tournamentInvitationRepository
                                .findByTeamIdAndTournamentIdAndStatus(
                                                teamId,
                                                tournamentId,
                                                TournamentInvitation.InvitationStatus.ACCEPTED);

                if (acceptedInvitations.isEmpty()) {
                        throw new IllegalStateException("Team has no accepted invitations for this tournament");
                }

                List<MemberEligibilityDTO> eligibleMembers = new ArrayList<>();
                List<MemberEligibilityDTO> ineligibleMembers = new ArrayList<>();

                for (TournamentInvitation invitation : acceptedInvitations) {
                        User user = invitation.getUser();

                        // ⭐ Check eligibility cho user này
                        EligibleResponse eligibilityCheck = checkUserEligibilityExcludingCurrentTeam(user.getId(),
                                        tournamentId,
                                        teamId);

                        // Lấy thông tin role từ TeamMember
                        TeamMember teamMember = teamMemberRepository.findByTeamAndUser(team, user)
                                        .orElse(null);
                        String role = teamMember != null ? teamMember.getRole().name() : "OFFICIAL";

                        // Build DTO
                        MemberEligibilityDTO memberDTO = MemberEligibilityDTO.builder()
                                        .userId(user.getId())
                                        .name(user.getName())
                                        .avatar(user.getAvatarUrl())
                                        .role(role)
                                        .isEligible(eligibilityCheck.isEligible())
                                        .ineligibleReason(eligibilityCheck.getDetailMessage())
                                        .build();

                        // Phân loại vào list phù hợp
                        if (eligibilityCheck.isEligible()) {
                                eligibleMembers.add(memberDTO);
                        } else {
                                ineligibleMembers.add(memberDTO);
                        }
                }

                boolean hasEligibleLeader = eligibleMembers.stream()
                                .anyMatch(m -> "LEADER".equals(m.getRole())); // ✅ String comparison

                // Đếm số thành viên hợp lệ không phải leader (OFFICIAL + SUBSTITUTE)
                long eligibleNonLeaderCount = eligibleMembers.stream()
                                .filter(m -> !"LEADER".equals(m.getRole()))
                                .count();

                // Điều kiện tối thiểu: 1 leader + 4 thành viên bất kỳ (OFFICIAL hoặc
                // SUBSTITUTE) = 5 eligible
                boolean canProceed = hasEligibleLeader && eligibleNonLeaderCount >= 4;

                String warningMessage = buildWarningMessage(
                                canProceed,
                                hasEligibleLeader,
                                eligibleNonLeaderCount,
                                ineligibleMembers.size());

                return TeamEligibilityReviewDTO.builder()
                                .teamId(teamId)
                                .teamName(team.getName())
                                .eligibleMembers(eligibleMembers)
                                .ineligibleMembers(ineligibleMembers)
                                .canProceed(canProceed)
                                .warningMessage(warningMessage)
                                .registrationFee(registration != null && registration.getRegistrationFee() != null
                                                ? registration.getRegistrationFee()
                                                : 0L)
                                .build();
        }

        private String validateTournamentRules(User user, Long tournamentId) {
                List<TournamentRule> tournamentRules = tournamentRuleRepository
                                .findByTournamentId(tournamentId);
                if (user.getIdentityCardBackImage() == null || user.getIdentityCardBackImage().isEmpty()
                                || user.getIdentityCardFrontImage() == null
                                || user.getIdentityCardFrontImage().isEmpty()
                                || user.getStudentCardImage() == null || user.getStudentCardImage().isEmpty()
                                || user.getIdentityCard() == null || user.getIdentityCard().isEmpty()
                                || user.getIdentityCardIssueDate() == null
                                || user.getIdentityCardIssuePlace() == null
                                || user.getIdentityCardIssuePlace().isEmpty()) {
                        return "Vui lòng điền đầy đủ thông tin CCCD/CMND và thẻ sinh viên để tham gia giải đấu";
                }
                for (TournamentRule rule : tournamentRules) {
                        if (rule == null || rule.getRuleKey() == null || rule.getRuleType() == null
                                        || !rule.getIsRequired()) {
                                continue;
                        }

                        // Kiểm tra giới tính
                        if ("gender".equals(rule.getRuleKey()) && rule.getRuleType() == RuleType.ENUM) {
                                if (rule.getValue() == null)
                                        continue;
                                try {
                                        Gender requiredGender = Gender.valueOf(rule.getValue().trim().toUpperCase());
                                        if (user.getGender() == null)
                                                return "Thành viên chưa cập nhật giới tính";
                                        if (user.getGender() != requiredGender) {
                                                return "Thành viên không đúng giới tính yêu cầu: "
                                                                + getGenderDisplayName(requiredGender);
                                        }
                                } catch (Exception e) {
                                }
                        }

                        // Kiểm tra min_age
                        if ("min_age".equals(rule.getRuleKey()) && rule.getRuleType() == RuleType.NUMBER) {
                                if (rule.getValue() == null)
                                        continue;
                                try {
                                        int minAge = Integer.parseInt(rule.getValue());
                                        if (user.getDateOfBirth() == null) {
                                                return "Thành viên chưa cập nhật ngày sinh";
                                        }
                                        int age = Period.between(user.getDateOfBirth(), LocalDate.now()).getYears();
                                        if (age < minAge) {
                                                return "Thành viên chưa đủ " + minAge + " tuổi (hiện tại: " + age
                                                                + " tuổi)";
                                        }
                                } catch (NumberFormatException e) {
                                }
                        }

                        // Kiểm tra max_age
                        if ("max_age".equals(rule.getRuleKey()) && rule.getRuleType() == RuleType.NUMBER) {
                                if (rule.getValue() == null)
                                        continue;
                                try {
                                        int maxAge = Integer.parseInt(rule.getValue());
                                        if (user.getDateOfBirth() == null) {
                                                return "Thành viên chưa cập nhật ngày sinh";
                                        }
                                        int age = Period.between(user.getDateOfBirth(), LocalDate.now()).getYears();
                                        if (age > maxAge) {
                                                return "Thành viên vượt quá độ tuổi cho phép " + maxAge
                                                                + " tuổi (hiện tại: " + age + " tuổi)";
                                        }
                                } catch (NumberFormatException e) {
                                }
                        }

                        // Kiểm tra ban (cấm thi đấu)
                        if ("ban".equals(rule.getRuleKey()) && rule.getRuleType() == RuleType.BOOLEAN) {
                                try {
                                        boolean checkBan = Boolean.parseBoolean(rule.getValue());
                                        if (checkBan) {
                                                boolean isBanned = banRepository.existsByUserIdAndStatusEquals(
                                                                user.getId(), BanStatus.ACTIVE);
                                                if (isBanned) {
                                                        return "Thành viên đang bị cấm tham gia thi đấu";
                                                }
                                        }
                                } catch (Exception e) {
                                }
                        }
                }

                return null; // All rules passed
        }

        private String getGenderDisplayName(Gender gender) {
                switch (gender) {
                        case MALE:
                                return "Nam";
                        case FEMALE:
                                return "Nữ";
                        case OTHER:
                                return "Khác";
                        default:
                                return gender.name();
                }
        }

        private String buildWarningMessage(
                        boolean canProceed,
                        boolean hasEligibleLeader,
                        long eligibleNonLeaderCount,
                        int ineligibleCount) {

                // Case 1: Không có leader hợp lệ
                if (!hasEligibleLeader) {
                        return "Đội trưởng không đủ điều kiện tham gia giải đấu này. " +
                                        "Vui lòng chuyển quyền đội trưởng cho thành viên hợp lệ khác";
                }

                // Case 2: Có leader hợp lệ nhưng không đủ 4 thành viên
                if (!canProceed && eligibleNonLeaderCount < 4) {
                        long needed = 4 - eligibleNonLeaderCount;
                        return String.format(
                                        "Đội hình chưa đủ thành viên. Cần thêm %d thành viên đủ điều kiện để đăng ký "
                                                        +
                                                        "(hiện tại: %d/4 thành viên). Vui lòng mời thêm thành viên hoặc kiểm tra điều kiện tham gia.",
                                        needed,
                                        eligibleNonLeaderCount);
                }

                // Case 3: Đủ điều kiện nhưng có người không hợp lệ
                if (canProceed && ineligibleCount > 0) {
                        return String.format(
                                        "Có %d thành viên không đủ điều kiện sẽ không được đăng ký cùng đội. " +
                                                        "Chỉ %d thành viên đủ điều kiện sẽ được thêm vào danh sách thi đấu.",
                                        ineligibleCount,
                                        (hasEligibleLeader ? 1 : 0) + eligibleNonLeaderCount);
                }

                // Case 4: Perfect - tất cả thành viên đều OK
                return "Đội hình đã sẵn sàng! Tất cả thành viên đều đủ điều kiện tham gia.";
        }
}
