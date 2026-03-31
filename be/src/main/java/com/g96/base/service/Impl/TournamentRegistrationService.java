package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.EligibleResponse;
import com.g96.base.dto.RegisterPersonalRequest;
import com.g96.base.dto.RegisterTeamRequest;
import com.g96.base.dto.UpdateRegistrationTeamInfoRequest;
import com.g96.base.dto.bracket.TeamNodeDTO;
import com.g96.base.enums.EnumHelper;
import com.g96.base.enums.Position;
import com.g96.base.enums.TeamMemberRole;
import com.g96.base.enums.TeamMemberStatus;
import com.g96.base.enums.TournamentStatus;
import com.g96.base.exception.ForbiddenException;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Team;
import com.g96.base.model.TeamMember;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentInvitation;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegistration.RegistrationStatus;
import com.g96.base.model.TournamentWaitingList;
import com.g96.base.model.User;
import com.g96.base.repository.TeamMemberRepository;
import com.g96.base.repository.TeamRepository;
import com.g96.base.repository.TournamentInvitationRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentWaitingListRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.ITournamentRegistrationService;
import com.g96.base.util.Events;

@Service
public class TournamentRegistrationService implements ITournamentRegistrationService {

    private final TournamentWaitingListRepository tournamentWaitingListRepository;
    private final UserRepository userRepository;
    private final TournamentRepository tournamentRepository;
    private final EligibilityService eligibilityService;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final TournamentRegistrationRepository registrationRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final TournamentRuleService tournamentRuleService;
    private final TournamentInvitationRepository tournamentInvitationRepository;
    private final PaymentService paymentService;

    public TournamentRegistrationService(TournamentWaitingListRepository tournamentWaitingListRepository,
            UserRepository userRepository, TournamentRepository tournamentRepository,
            EligibilityService eligibilityService,
            TeamRepository teamRepository, TeamMemberRepository teamMemberRepository,
            TournamentRegistrationRepository registrationRepository,
            ApplicationEventPublisher eventPublisher,
            TournamentRuleService tournamentRuleService,
            TournamentInvitationRepository tournamentInvitationRepository,
            @Lazy PaymentService paymentService) {
        this.tournamentWaitingListRepository = tournamentWaitingListRepository;
        this.userRepository = userRepository;
        this.tournamentRepository = tournamentRepository;
        this.eligibilityService = eligibilityService;
        this.tournamentInvitationRepository = tournamentInvitationRepository;
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.registrationRepository = registrationRepository;
        this.eventPublisher = eventPublisher;
        this.tournamentRuleService = tournamentRuleService;
        this.paymentService = paymentService;
    }

    public void registerForPersonal(RegisterPersonalRequest request) {
        try {
            // Check eligibility trước khi đăng ký
            EligibleResponse eligible = eligibilityService.checkUserEligibility(request.getUserId(),
                    request.getTournamentId());
            if (!eligible.isEligible()) {
                throw new IllegalArgumentException(eligible.getIneligibleReason().toString());
            }

            var existingEntry = tournamentWaitingListRepository
                    .findByUserIdAndTournamentId(request.getUserId(), request.getTournamentId());
            if (existingEntry.isPresent()) {
                existingEntry.get().setIsSeeking(true);
                existingEntry.get().setCreatedDate(LocalDateTime.now());
                tournamentWaitingListRepository.save(existingEntry.get());
                return;
            }

            Position mainPosition = new EnumHelper<>(Position.class)
                    .fromString(request.getMainPosition());
            if (mainPosition == null) {
                throw new NotFoundException("Position not found");
            }

            Position subPosition = new EnumHelper<>(Position.class)
                    .fromString(request.getSubPosition());
            if (subPosition == null) {
                subPosition = Position.ALL;
            }

            Optional<User> user = userRepository.findById(request.getUserId());
            if (user.isEmpty()) {
                throw new NotFoundException("User not found");
            }
            var tournament = tournamentRepository.findById(request.getTournamentId());
            if (tournament.isEmpty()) {
                throw new NotFoundException("Tournament not found");
            }
            if (tournament.get().getStatus() != TournamentStatus.REGISTRATION_OPEN) {
                throw new IllegalStateException("Tournament is not open for registration");
            }
            var waitingListEntry = TournamentWaitingList.builder()
                    .tournament(tournament.get())
                    .user(user.get())
                    .mainPosition(mainPosition)
                    .subPosition(subPosition)
                    .isSeeking(true)
                    .description(request.getDescription())
                    .createdDate(LocalDateTime.now())
                    .build();
            tournamentWaitingListRepository.save(waitingListEntry);
        } catch (NotFoundException e) {
            throw e;
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Failed to register for personal tournament", e);
        }
    }

    public boolean isTournamentValidForRegistration(Long tournamentId) {
        var tournament = tournamentRepository.findById(tournamentId);
        if (tournament.isEmpty()) {
            throw new NotFoundException("Tournament not found");
        }
        if (tournament.get().getStatus() != TournamentStatus.REGISTRATION_OPEN) {
            throw new IllegalStateException("Tournament is not open for registration");
        }
        return true;
    }

    @Transactional
    public TournamentRegistration registerForTeam(RegisterTeamRequest request) {
        Tournament tournament = tournamentRepository.findById(request.getTournamentId())
                .orElseThrow(() -> new NotFoundException("Tournament not found"));
        if (tournament.getStatus() != TournamentStatus.REGISTRATION_OPEN) {
            throw new IllegalStateException("Tournament is not open for registration");
        }

        Team team = teamRepository.findById(request.getTeamId())
                .orElseThrow(() -> new NotFoundException("Team not found"));

        List<TournamentRegistration> existing = registrationRepository
                .findByTournamentIdAndTeamIdAndStatusIn(tournament.getId(), team.getId(), List.of(
                        RegistrationStatus.CONFIRMED,
                        RegistrationStatus.PENDING));
        if (!existing.isEmpty()) {
            throw new IllegalStateException("Team already registered for this tournament");
        }

        long pendingCount = tournamentInvitationRepository
                .findByTeamIdAndTournamentIdAndStatus(team.getId(), tournament.getId(),
                        TournamentInvitation.InvitationStatus.PENDING)
                .size();

        if (pendingCount > 0) {
            throw new IllegalArgumentException(
                    String.format(
                            "Còn %d lời mời đang chờ phản hồi. Vui lòng đợi thành viên phản hồi trước khi đăng ký.",
                            pendingCount));
        }

        List<TournamentInvitation> activeMemberInvitations = tournamentInvitationRepository
                .findAcceptedInvitationsFromActiveMembers(
                        team.getId(),
                        tournament.getId(),
                        TournamentInvitation.InvitationStatus.ACCEPTED,
                        TeamMemberStatus.ACTIVE);

        if (activeMemberInvitations.isEmpty()) {
            throw new IllegalArgumentException("Không có thành viên nào chấp nhận lời mời tham gia giải đấu");
        }

        int validAcceptedCount = 0;
        boolean hasLeader = false;
        List<String> ineligibleMembers = new ArrayList<>();

        for (TournamentInvitation invitation : activeMemberInvitations) {
            User user = invitation.getUser();

            var eligibility = eligibilityService.checkUserEligibilityForTeam(user.getId(), tournament.getId());
            if (eligibility != null && eligibility.isEligible()) {
                validAcceptedCount++;

                TeamMember teamMember = teamMemberRepository.findByTeamAndUser(team, user)
                        .orElse(null);
                if (teamMember != null && teamMember.getRole() == TeamMemberRole.LEADER) {
                    hasLeader = true;
                }
            } else {
                ineligibleMembers.add(user.getName());
                invitation.setStatus(TournamentInvitation.InvitationStatus.EXPIRED);
                tournamentInvitationRepository.save(invitation);
            }
        }

        if (!ineligibleMembers.isEmpty()) {
            // String memberNames = String.join(", ", ineligibleMembers);
            // throw new IllegalArgumentException(
            // String.format("Một số thành viên đã chấp nhận không còn hợp lệ %s. " +
            // "Vui lòng gửi lại lời mời cho thành viên khác.", memberNames));
        }

        if (!hasLeader) {
            throw new IllegalArgumentException("Team leader chưa chấp nhận lời mời tham gia giải");
        }

        if (validAcceptedCount < 5) {
            throw new IllegalArgumentException(
                    String.format("Không đủ thành viên hợp lệ đã chấp nhận. Cần tối thiểu 5, hiện có %d",
                            validAcceptedCount));
        }

        String teamNameForRegistration = (request.getCustomTeamName() != null
                && !request.getCustomTeamName().trim().isEmpty())
                        ? request.getCustomTeamName().trim()
                        : team.getName();

        TournamentRegistration registration = TournamentRegistration.builder()
                .tournament(tournament)
                .team(team)
                .teamName(teamNameForRegistration)
                .registrationDate(LocalDateTime.now())
                .status(TournamentRegistration.RegistrationStatus.PENDING)
                .registrationFee(tournament.getRegistrationFee())
                .build();

        TournamentRegistration savedRegistration = registrationRepository.save(registration);

        return savedRegistration;
    }

    /**
     * Xử lý Công tắc "Mở/Đóng Tuyển thành viên"
     */
    public void updateRecruitmentStatus(Long registrationId, boolean isRecruiting, User currentUser) {
        // 1. Tìm đơn đăng ký
        TournamentRegistration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new NotFoundException("Registration not found"));

        // 2. Authorize the leader
        findTeamAndVerifyLeader(registration.getTeam().getId(), currentUser);
        // 3. Kiểm tra trạng thái hiện tại (chỉ cho phép thay đổi khi đang PENDING hoặc
        // RECRUITING)
        if (registration.getStatus() != RegistrationStatus.PENDING
                && registration.getStatus() != RegistrationStatus.RECRUITING) {
            throw new ForbiddenException(
                    "Cannot change recruitment status for a registration that is not pending or recruiting.");
        }

        // 4. Cập nhật trạng thái
        if (isRecruiting) {
            registration.setStatus(RegistrationStatus.RECRUITING);
        } else {
            registration.setStatus(RegistrationStatus.PENDING);
        }

        registrationRepository.save(registration);
    }

    public Optional<TournamentRegistration> getRegistrationByUserIdAndTournamentId(Long userId, Long tournamentId) {
        return registrationRepository.findByUserIdAndTournamentId(userId, tournamentId);
    }

    public boolean isUserRegistered(Long userId, Long tournamentId) {
        Optional<TournamentRegistration> registrationConfirmed = registrationRepository
                .findByUserIdAndTournamentIdAndStatus(userId, tournamentId,
                        RegistrationStatus.CONFIRMED);

        Optional<TournamentRegistration> registrationPending = registrationRepository
                .findByUserIdAndTournamentIdAndStatus(userId, tournamentId,
                        RegistrationStatus.PENDING);

        if (registrationConfirmed.isEmpty()
                && registrationPending.isEmpty()) {
            return false;
        }

        // return tournamentRosterRepository.existsByTournamentRegistrationAndUser(
        // registrationConfirmed.get(),
        // userRepository.findById(userId).orElse(null));

        return true;
    }

    public void cancelRegistration(Long registrationId) {
        TournamentRegistration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new RuntimeException("Registration not found"));

        long refundAmount = registration.getRegistrationFee();

        eventPublisher.publishEvent(
                new Events.RefundRequestedEvent(
                        this,
                        registrationId,
                        refundAmount,
                        "Team self-cancellation"));
    }

    @Transactional
    public void updateRegistrationAfterRefund(TournamentRegistration registration, String reason) {
        registration.setStatus(TournamentRegistration.RegistrationStatus.CANCELLED);
        Tournament tournament = registration.getTournament();
        if (tournament.getStatus() == TournamentStatus.CANCELLED) {
            registration.setAdminNotes(tournament.getCancellationReason());
        } else {
            registration.setAdminNotes("");
        }
        registrationRepository.save(registration);
    }

    private Team findTeamAndVerifyLeader(Long teamId, User user) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));
        teamMemberRepository.findByTeamAndUserAndStatus(team, user, TeamMemberStatus.ACTIVE)
                .filter(member -> member.getRole() == TeamMemberRole.LEADER)
                .orElseThrow(() -> new ForbiddenException("Hành động này chỉ dành cho đội trưởng."));
        return team;
    }

    private long calculateRefundAmount(TournamentRegistration registration) {
        long amount = (tournamentRuleService.ruleRefunded(registration.getTournament().getId()) / 100)
                * registration.getRegistrationFee();
        return amount;
    }

    @Override
    public List<TournamentRegistration> getRegistrationsByTournament(Long tournamentId) {
        // Verify tournament exists
        tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found"));
        return registrationRepository.findByTournamentId(tournamentId);
    }

    @Override
    @Transactional
    public TournamentRegistration cancelRegistration(Long registrationId, Boolean isRefunded) {
        TournamentRegistration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new NotFoundException("Tournament registration not found"));

        if (registration.getStatus() == RegistrationStatus.CANCELLED) {
            throw new ForbiddenException("Registration is already cancelled");
        }

        // Hủy các transaction PENDING liên quan (bao gồm hủy PayOS payment link và giải
        // phóng slot)
        if (registration.getTeam() != null && registration.getTournament() != null) {
            try {
                paymentService.cancelTransaction(
                        registration.getTournament().getId(),
                        registration.getTeam().getId());
            } catch (Exception e) {
                // Log nhưng không throw để vẫn cho phép hủy registration
                System.out.println("Warning: Could not cancel transactions - " + e.getMessage());
            }
        }

        registration.setStatus(RegistrationStatus.CANCELLED);

        if (isRefunded != null && isRefunded) {
            long refundAmount = calculateRefundAmount(registration);
            String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
            String refundNote = String.format("[REFUNDED %s] Amount: %d VND", timestamp, refundAmount);

            String existingNotes = registration.getAdminNotes();
            if (existingNotes != null && !existingNotes.isEmpty()) {
                registration.setAdminNotes(existingNotes + "\n" + refundNote);
            } else {
                registration.setAdminNotes(refundNote);
            }

            eventPublisher.publishEvent(
                    new Events.RefundRequestedEvent(
                            this,
                            registrationId,
                            refundAmount,
                            "Registration cancelled by admin"));
        } else {
            String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
            String cancelNote = String.format("[CANCELLED %s] No refund", timestamp);

            String existingNotes = registration.getAdminNotes();
            if (existingNotes != null && !existingNotes.isEmpty()) {
                registration.setAdminNotes(existingNotes + "\n" + cancelNote);
            } else {
                registration.setAdminNotes(cancelNote);
            }
        }

        return registrationRepository.save(registration);
    }

    public List<TeamNodeDTO> getValidRegisteredTeams(Long tournamentId) {
        List<TournamentRegistration> confirmedRegistrations = registrationRepository.findByTournamentIdAndStatus(
                tournamentId, TournamentRegistration.RegistrationStatus.CONFIRMED);

        List<TeamNodeDTO> teamNodes = new ArrayList<>();
        for (TournamentRegistration reg : confirmedRegistrations) {
            Team team = reg.getTeam();
            if (team != null) {
                TeamNodeDTO dto = new TeamNodeDTO();
                dto.setId(team.getId());
                dto.setName(team.getName());
                dto.setLogoUrl(team.getLogoUrl());
                teamNodes.add(dto);
            }
        }
        return teamNodes;
    }

    @Override
    @Transactional
    public void updateRegistrationTeamInfo(Long registrationId, UpdateRegistrationTeamInfoRequest dto,
            User currentUser) {
        TournamentRegistration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy đăng ký với ID: " + registrationId));

        if (registration.getTeam() == null) {
            throw new ForbiddenException("Registration không liên kết với team.");
        }

        Team team = registration.getTeam();
        TeamMember leaderMember = teamMemberRepository
                .findByTeamAndUserAndStatus(team, currentUser, TeamMemberStatus.ACTIVE)
                .orElseThrow(() -> new ForbiddenException("Chỉ đội trưởng mới được chỉnh sửa thông tin đội."));

        if (leaderMember.getRole() != TeamMemberRole.LEADER) {
            throw new ForbiddenException("Chỉ đội trưởng mới được chỉnh sửa thông tin đội.");
        }

        if (registration.getStatus() == RegistrationStatus.CONFIRMED) {
            throw new IllegalStateException("Không thể chỉnh sửa khi đã hoàn tất đăng ký.");
        }

        if (dto.getTeamName() != null && !dto.getTeamName().trim().isEmpty()) {
            String newTeamName = dto.getTeamName().trim();

            String normalizedNewName = normalizeTeamName(newTeamName);
            List<TournamentRegistration> confirmedRegs = registrationRepository.findByTournamentAndStatusIn(
                    registration.getTournament(), List.of(RegistrationStatus.CONFIRMED));

            for (TournamentRegistration confirmedReg : confirmedRegs) {
                if (confirmedReg.getId().equals(registrationId)) {
                    continue;
                }
                String normalizedExistingName = normalizeTeamName(confirmedReg.getTeamName());
                if (normalizedNewName.equals(normalizedExistingName)) {
                    throw new IllegalArgumentException(
                            "Tên đội '" + newTeamName + "' đã được sử dụng bởi một đội khác.");
                }
            }

            registration.setTeamName(newTeamName);
        }

        registration.setTeamLogoUrl(dto.getTeamLogoUrl()); // Có thể null

        registrationRepository.save(registration);
    }

    @Override
    public boolean isTeamNameAvailable(Long registrationId, String teamName) {
        TournamentRegistration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy registration"));

        String normalizedNewName = normalizeTeamName(teamName);

        List<TournamentRegistration> confirmedRegs = registrationRepository
                .findByTournamentAndStatusIn(
                        registration.getTournament(),
                        List.of(RegistrationStatus.CONFIRMED, RegistrationStatus.PENDING));

        for (TournamentRegistration reg : confirmedRegs) {
            if (reg.getId().equals(registrationId)) {
                continue;
            }
            String normalizedExisting = normalizeTeamName(reg.getTeamName());
            if (normalizedNewName.equals(normalizedExisting)) {
                return false;
            }
        }

        return true;
    }

    @Override
    public boolean isTeamNameAvailableInTournament(Long tournamentId, String teamName) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy giải đấu"));

        String normalizedNewName = normalizeTeamName(teamName);

        List<TournamentRegistration> existingRegs = registrationRepository
                .findByTournamentAndStatusIn(
                        tournament,
                        List.of(RegistrationStatus.CONFIRMED, RegistrationStatus.PENDING));

        for (TournamentRegistration reg : existingRegs) {
            String normalizedExisting = normalizeTeamName(reg.getTeamName());
            if (normalizedNewName.equals(normalizedExisting)) {
                return false; // Tên đã tồn tại
            }
        }

        return true; // Tên khả dụng
    }

    private String normalizeTeamName(String teamName) {
        if (teamName == null) {
            return "";
        }
        return teamName.toLowerCase().replaceAll("\\s+", "").trim();
    }
}
