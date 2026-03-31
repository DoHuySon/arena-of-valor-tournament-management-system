package com.g96.base.service.Impl;

import com.g96.base.dto.EligibleResponse;
import com.g96.base.dto.TeamEligibilityReviewDTO;
import com.g96.base.enums.Position;
import com.g96.base.enums.TeamMemberStatus;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Team;
import com.g96.base.model.TeamMember;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegistration.RegistrationStatus;
import com.g96.base.model.TournamentRoster;
import com.g96.base.repository.TeamMemberRepository;
import com.g96.base.repository.TeamRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.service.INotificationService;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.LockTimeoutException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class TournamentRosterService {

    private final TournamentRegistrationRepository tournamentRegistrationRepository;
    private final TeamRepository teamRepository;
    private final TournamentRepository tournamentRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final TournamentRosterRepository tournamentRosterRepository;
    private final EligibilityService eligibilityService;
    private final EntityManager entityManager;
    private final SlotReservationService slotReservationService;
    private final INotificationService notificationService;

    public TournamentRosterService(
            TournamentRegistrationRepository tournamentRegistrationRepository,
            TeamRepository teamRepository,
            TournamentRepository tournamentRepository,
            TeamMemberRepository teamMemberRepository,
            TournamentRosterRepository tournamentRosterRepository,
            EligibilityService eligibilityService,
            EntityManager entityManager,
            SlotReservationService slotReservationService,
            INotificationService notificationService) {
        this.tournamentRegistrationRepository = tournamentRegistrationRepository;
        this.teamRepository = teamRepository;
        this.tournamentRepository = tournamentRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.tournamentRosterRepository = tournamentRosterRepository;
        this.eligibilityService = eligibilityService;
        this.entityManager = entityManager;
        this.slotReservationService = slotReservationService;
        this.notificationService = notificationService;
    }

    @Transactional(rollbackFor = Exception.class)
    public void finalizeRoster(Long tournamentId, Long teamId) {

        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found with id: " + tournamentId));
        System.out.println("Tournament found: " + tournament.getTitle());

        List<TournamentRegistration> listRegistration = tournamentRegistrationRepository
                .findByTournamentIdAndTeamIdAndStatusIn(tournamentId, teamId, List.of(RegistrationStatus.PENDING));
        if (listRegistration.isEmpty()) {
            throw new NotFoundException(
                    "Registration not found for team " + teamId + " in tournament " + tournamentId);
        }
        TournamentRegistration registration = listRegistration.get(0);

        if (registration.getStatus() == RegistrationStatus.CONFIRMED) {
            return;
        }
        System.out.println("Registration found, status: " + registration.getStatus());

        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found with id: " + teamId));

        TeamEligibilityReviewDTO eligibility = eligibilityService.checkTeamEligibilityForTournament(teamId,
                tournamentId);
        List<Long> eligibleUserIds = eligibility.getEligibleMembers().stream()
                .map(m -> m.getUserId())
                .toList();

        List<TeamMember> activeMembers = teamMemberRepository.findAllByTeamAndStatus(team, TeamMemberStatus.ACTIVE)
                .stream()
                .filter(member -> eligibleUserIds.contains(member.getUser().getId()))
                .toList();

        if (activeMembers.isEmpty()) {
            throw new IllegalStateException("Team has no eligible active members.");
        }
        System.out.println("Eligible active members count: " + activeMembers.size());

        List<TournamentRoster> savedRosters = saveRosterEntries(registration, activeMembers, tournamentId, teamId);

        tournamentRepository.save(tournament);

        registration.setStatus(RegistrationStatus.CONFIRMED);
        tournamentRegistrationRepository.save(registration);

        sendRegistrationSuccessNotifications(savedRosters, tournament, team);

        System.out.println("=== finalizeRoster completed successfully ===");
    }

    @Transactional
    public void finalizeFreeTournament(long tournamentId, long teamId) {

        Tournament tournament = tournamentRepository.findByIdWithLock(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found with id: " + tournamentId));

        List<TournamentRegistration> listRegistration = tournamentRegistrationRepository
                .findByTournamentIdAndTeamIdAndStatusIn(tournamentId, teamId, List.of(RegistrationStatus.PENDING));
        if (listRegistration.isEmpty()) {
            throw new NotFoundException(
                    "Registration not found for team " + teamId + " in tournament " + tournamentId);
        }
        TournamentRegistration registration = listRegistration.get(0);

        Long registrationFee = registration.getRegistrationFee();
        if (registrationFee != null && registrationFee > 0) {
            throw new IllegalArgumentException(
                    "Giải đấu này yêu cầu thanh toán. Vui lòng sử dụng phương thức thanh toán.");
        }

        if (registration.getStatus() == RegistrationStatus.CONFIRMED) {
            throw new IllegalStateException("Team đã hoàn tất đăng ký.");
        }

        int maxTeams = tournament.getNumberOfTeam();
        long currentConfirmed = tournamentRegistrationRepository.countByTournamentIdAndStatus(
                tournamentId, RegistrationStatus.CONFIRMED);

        int availableSlots = maxTeams - (int) currentConfirmed;
        System.out.println("🔍 Slot check: confirmed=" + currentConfirmed + ", max=" + maxTeams);

        if (availableSlots <= 0) {
            throw new IllegalStateException("Rất tiếc, giải đấu đã đầy slot ngay trước khi bạn xác nhận.");
        }

        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found with id: " + teamId));

        TeamEligibilityReviewDTO eligibility = eligibilityService.checkTeamEligibilityForTournament(teamId,
                tournamentId);
        List<Long> eligibleUserIds = eligibility.getEligibleMembers().stream()
                .map(m -> m.getUserId())
                .toList();

        List<TeamMember> activeMembers = teamMemberRepository.findAllByTeamAndStatus(team, TeamMemberStatus.ACTIVE)
                .stream()
                .filter(member -> eligibleUserIds.contains(member.getUser().getId()))
                .toList();

        if (activeMembers.isEmpty()) {
            throw new IllegalStateException("Team has no eligible active members.");
        }
        System.out.println("Eligible active members count: " + activeMembers.size());

        List<TournamentRoster> savedRosters = saveRosterEntries(registration, activeMembers, tournamentId, teamId);

        tournamentRepository.save(tournament);

        registration.setStatus(RegistrationStatus.CONFIRMED);
        tournamentRegistrationRepository.save(registration);

        sendRegistrationSuccessNotifications(savedRosters, tournament, team);

        System.out.println("=== finalizeFreeTournament completed successfully ===");
    }

    @SuppressWarnings("unused")
    private void validateTeamEligibility(Long tournamentId, Long teamId, Tournament tournament,
            List<TeamMember> activeMembers) {
        System.out.println("Validating team eligibility...");

        TeamEligibilityReviewDTO eligibility = eligibilityService.checkTeamEligibilityForTournament(teamId,
                tournamentId);

        System.out.println("🔍 Eligibility check result:");
        System.out.println("  - canProceed: " + eligibility.isCanProceed());
        System.out.println("  - warningMessage: " + eligibility.getWarningMessage());
        System.out.println("  - eligibleMembers count: " + eligibility.getEligibleMembers().size());
        System.out.println("  - ineligibleMembers count: " + eligibility.getIneligibleMembers().size());

        if (!eligibility.isCanProceed()) {
            throw new IllegalStateException("Team không đủ điều kiện: " + eligibility.getWarningMessage());
        }

        for (TeamMember member : activeMembers) {
            EligibleResponse userEligibility = eligibilityService.checkUserEligibilityExcludingCurrentTeam(
                    member.getUser().getId(), tournamentId, teamId);
            if (!userEligibility.isEligible()) {
                throw new IllegalStateException(
                        "User " + member.getUser().getId() + " không hợp lệ: " + userEligibility.getDetailMessage());
            }
            if (tournamentRosterRepository.hasConflictingRosters(member.getUser(), tournamentId,
                    tournament.getRegistrationOpenDate().toLocalDate(), tournament.getEndDate())) {
                throw new IllegalStateException(
                        "User " + member.getUser().getId() + " có conflict thời gian với giải khác");
            }
        }
        System.out.println("Team eligibility validation passed");
    }

    private List<TournamentRoster> saveRosterEntries(TournamentRegistration registration,
            List<TeamMember> activeMembers,
            Long tournamentId, Long teamId) {
        System.out.println("Saving roster entries...");
        List<TournamentRoster> savedRosters = new java.util.ArrayList<>();
        Position[] positions = Position.values(); // [TOP, JUNGLE, MID, ADC, SUPPORT]
        int positionIndex = 0;
        for (TeamMember member : activeMembers) {
            EligibleResponse userEligibility = eligibilityService.checkUserEligibilityExcludingCurrentTeam(
                    member.getUser().getId(), tournamentId, teamId);
            if (userEligibility.isEligible()) {
                TournamentRoster roster = new TournamentRoster();
                roster.setUser(member.getUser());
                roster.setTournamentRegistration(registration);
                roster.setRole(member.getRole());
                if (positionIndex < positions.length) {
                    roster.setPosition(positions[positionIndex]);
                    positionIndex++;
                } else {
                    roster.setPosition(positions[0]);
                    System.out.println("Warning: More members than available positions. Reusing TOP for user: "
                            + member.getUser().getId());
                }
                roster.setRealName(member.getUser().getName());
                TournamentRoster savedRoster = tournamentRosterRepository.save(roster);
                savedRosters.add(savedRoster);
                System.out.println("Saved roster for user: " + member.getUser().getId());
            }
        }
        System.out.println("Total roster entries saved: " + savedRosters.size());
        return savedRosters;
    }

    private void sendRegistrationSuccessNotifications(List<TournamentRoster> savedRosters, Tournament tournament,
            Team team) {
        try {
            String tournamentName = tournament.getTitle();
            String tournamentUrl = "/tournaments/" + tournament.getId();

            System.out.println("🔔 Sending notifications to " + savedRosters.size() + " roster members");

            for (TournamentRoster roster : savedRosters) {
                try {
                    TournamentRegistration registration = roster.getTournamentRegistration();
                    String teamName = registration.getTeamName();

                    Map<String, Object> vars = new HashMap<>();
                    vars.put("tournamentName", tournamentName);
                    vars.put("teamName", teamName);
                    vars.put("memberName", roster.getUser().getUsername());

                    Map<String, Object> notificationData = new HashMap<>();
                    notificationData.put("tournamentId", tournament.getId());
                    notificationData.put("teamId", team.getId());
                    notificationData.put("registrationId", registration.getId());

                    System.out.println("📤 Sending notification to userId: " + roster.getUser().getId() + " ("
                            + roster.getUser().getUsername() + ")");

                    notificationService.send(
                            roster.getUser().getId(),
                            "TOURNAMENT_REGISTRATION_SUCCESS",
                            vars,
                            notificationData,
                            tournamentUrl,
                            false);

                    System.out.println("✅ Notification sent successfully to userId: " + roster.getUser().getId());
                } catch (Exception e) {
                    System.err.println("❌ Failed to send notification to user " + roster.getUser().getId() + ": "
                            + e.getMessage());
                    e.printStackTrace();
                }
            }

            System.out.println("✅ All notifications sent successfully");
        } catch (Exception e) {
            System.err.println("❌ Error sending registration success notifications: " + e.getMessage());
            e.printStackTrace();
        }
    }

}
