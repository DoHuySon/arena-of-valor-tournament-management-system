package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.TournamentInvitationDTO;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Team;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentInvitation;
import com.g96.base.model.TournamentInvitation.InvitationStatus;
import com.g96.base.model.User;
import com.g96.base.repository.TeamRepository;
import com.g96.base.repository.TournamentInvitationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.ITournamentInvitationService;

@Service
public class TournamentInvitationService implements ITournamentInvitationService {

        private final TournamentInvitationRepository invitationRepository;
        private final UserRepository userRepository;
        private final TeamRepository teamRepository;
        private final TournamentRepository tournamentRepository;
        private final UserService userService;
        private final com.g96.base.service.INotificationService notificationService;
        private final com.g96.base.repository.TeamMemberRepository teamMemberRepository;
        private final TournamentWaitingListService waitingListService;

        public TournamentInvitationService(TournamentInvitationRepository invitationRepository,
                        UserRepository userRepository, TeamRepository teamRepository,
                        TournamentRepository tournamentRepository,
                        UserService userService, com.g96.base.service.INotificationService notificationService,
                        com.g96.base.repository.TeamMemberRepository teamMemberRepository,
                        TournamentWaitingListService waitingListService) {
                this.invitationRepository = invitationRepository;
                this.userRepository = userRepository;
                this.teamRepository = teamRepository;
                this.tournamentRepository = tournamentRepository;
                this.userService = userService;
                this.notificationService = notificationService;
                this.teamMemberRepository = teamMemberRepository;
                this.waitingListService = waitingListService;
        }

        public List<TournamentInvitationDTO> getPendingInvitations(Long userId) {
                List<TournamentInvitation> invitations = invitationRepository.findPendingInvitationsByUserId(userId);

                return invitations.stream()
                                .map(this::convertToDTO)
                                .collect(Collectors.toList());
        }

        public List<TournamentInvitationDTO> getInvitationsByTeamAndTournament(Long teamId, Long tournamentId) {
                // Chỉ lấy PENDING và ACCEPTED invitations (không lấy REJECTED, CANCELLED,
                // EXPIRED)
                List<TournamentInvitation> invitations = invitationRepository
                                .findByTeamIdAndTournamentIdAndStatusIn(teamId, tournamentId,
                                                java.util.List.of(InvitationStatus.PENDING, InvitationStatus.ACCEPTED));

                return invitations.stream()
                                .map(this::convertToDTO)
                                .collect(Collectors.toList());
        }

        public List<TournamentInvitationDTO> getInvitationsByTeamAndTournamentAndStatus(Long teamId, Long tournamentId,
                        InvitationStatus status) {
                List<TournamentInvitation> invitations = invitationRepository
                                .findByTeamIdAndTournamentIdAndStatus(teamId, tournamentId, status);

                return invitations.stream()
                                .map(this::convertToDTO)
                                .collect(Collectors.toList());
        }

        @Transactional
        public TournamentInvitationDTO respondToInvitation(Long invitationId, Long userId, String action) {
                TournamentInvitation invitation = invitationRepository.findById(invitationId)
                                .orElseThrow(() -> new NotFoundException("Không tìm thấy lời mời tham gia giải đấu"));
                // Kiểm tra user có quyền phản hồi lời mời này không
                if (!Objects.equals(invitation.getUser().getId(), userId)) {
                        throw new RuntimeException("Bạn không có quyền phản hồi lời mời này");
                }

                // Kiểm tra status hiện tại
                if (invitation.getStatus() != InvitationStatus.PENDING) {
                        throw new RuntimeException("Lời mời này đã được phản hồi rồi");
                }

                if (invitation.getExpiredDate() != null && invitation.getExpiredDate().isBefore(LocalDateTime.now())) {
                        invitation.setStatus(InvitationStatus.EXPIRED);
                        invitationRepository.save(invitation);
                        throw new RuntimeException("Lời mời này đã hết hạn");
                }

                // CRITICAL: Check if user is still an ACTIVE member of the team before allowing
                // response
                Team team = invitation.getTeam();
                User user = invitation.getUser();
                boolean isStillActiveMember = teamMemberRepository
                                .findByUserAndTeamAndStatus(user, team, com.g96.base.enums.TeamMemberStatus.ACTIVE)
                                .isPresent();

                if (!isStillActiveMember) {
                        throw new RuntimeException(
                                        "Không thể phản hồi: Bạn không còn là thành viên của đội này");
                }

                if ("accept".equalsIgnoreCase(action)) {
                        Long tournamentIdToCheck = invitation.getTournament() != null
                                        ? invitation.getTournament().getId()
                                        : null;
                        if (tournamentIdToCheck != null) {
                                List<TournamentInvitation> alreadyAcceptedInvitations = invitationRepository
                                                .findByUserIdAndTournamentIdAndStatus(userId, tournamentIdToCheck,
                                                                InvitationStatus.ACCEPTED);

                                boolean hasAcceptedOtherTeam = alreadyAcceptedInvitations.stream()
                                                .anyMatch(inv -> !inv.getId().equals(invitationId));

                                if (hasAcceptedOtherTeam) {
                                        throw new RuntimeException(
                                                        "Bạn đã xác nhận tham gia giải đấu này với một đội khác");
                                }
                        }

                        invitation.setStatus(InvitationStatus.ACCEPTED);
                        Long tournamentId = invitation.getTournament() != null ? invitation.getTournament().getId()
                                        : null;
                        if (tournamentId != null) {
                                List<TournamentInvitation> otherPendingInvitations = invitationRepository
                                                .findPendingInvitationsByUserId(userId)
                                                .stream()
                                                .filter(inv -> !inv.getId().equals(invitationId) &&
                                                                inv.getTournament() != null &&
                                                                inv.getTournament().getId().equals(tournamentId))
                                                .collect(Collectors.toList());

                                // Auto-decline all other pending invitations for this tournament
                                for (TournamentInvitation otherInv : otherPendingInvitations) {
                                        otherInv.setStatus(InvitationStatus.REJECTED);
                                        invitationRepository.save(otherInv);

                                        // Update notification status
                                        notificationService.updateInvitationStatus(userId, otherInv.getId(),
                                                        "TOURNAMENT_INVITE", "DECLINED");
                                }
                                waitingListService.leaveWaitingList(userId, tournamentId);

                        }

                        // Update notification status for receiver list
                        notificationService.updateInvitationStatus(userId, invitationId, "TOURNAMENT_INVITE",
                                        "ACCEPTED");
                        // Notify inviter (team leader) about acceptance
                        if (invitation.getInvitedBy() != null) {
                                User inviter = userRepository.findByEmail(invitation.getInvitedBy());
                                if (inviter != null) {
                                        java.util.Map<String, Object> vars = new java.util.HashMap<>();
                                        vars.put("inviteeName", invitation.getUser().getName());
                                        vars.put("tournamentName",
                                                        invitation.getTournament() != null
                                                                        ? invitation.getTournament().getTitle()
                                                                        : "");
                                        java.util.Map<String, Object> data = new java.util.HashMap<>();
                                        data.put("inviteId", invitation.getId());
                                        data.put("teamId", invitation.getTeam().getId());
                                        data.put("tournamentId",
                                                        invitation.getTournament() != null
                                                                        ? invitation.getTournament().getId()
                                                                        : null);
                                        data.put("status", invitation.getStatus().name());
                                        data.put("type", "TOURNAMENT_INVITE_ACCEPTED");
                                        // Action URL: trang chi tiết giải đấu
                                        notificationService.send(inviter.getId(), "TOURNAMENT_INVITE_ACCEPTED", vars,
                                                        data,
                                                        "/tournaments/"
                                                                        + (invitation.getTournament() != null
                                                                                        ? invitation.getTournament()
                                                                                                        .getId()
                                                                                        : ""),
                                                        false);
                                }
                        }
                } else if ("decline".equalsIgnoreCase(action) || "reject".equalsIgnoreCase(action)) {
                        invitation.setStatus(InvitationStatus.REJECTED);
                        notificationService.updateInvitationStatus(userId, invitationId, "TOURNAMENT_INVITE",
                                        "DECLINED");
                        if (invitation.getInvitedBy() != null) {
                                User inviter = userRepository.findByEmail(invitation.getInvitedBy());
                                if (inviter != null) {
                                        java.util.Map<String, Object> vars = new java.util.HashMap<>();
                                        vars.put("inviteeName", invitation.getUser().getName());
                                        vars.put("tournamentName",
                                                        invitation.getTournament() != null
                                                                        ? invitation.getTournament().getTitle()
                                                                        : "");
                                        java.util.Map<String, Object> data = new java.util.HashMap<>();
                                        data.put("inviteId", invitation.getId());
                                        data.put("teamId", invitation.getTeam().getId());
                                        data.put("tournamentId",
                                                        invitation.getTournament() != null
                                                                        ? invitation.getTournament().getId()
                                                                        : null);
                                        data.put("status", invitation.getStatus().name());
                                        data.put("type", "TOURNAMENT_INVITE_DECLINED");
                                        // Action URL: trang chi tiết giải đấu
                                        notificationService.send(inviter.getId(), "TOURNAMENT_INVITE_DECLINED", vars,
                                                        data,
                                                        "/tournaments/"
                                                                        + (invitation.getTournament() != null
                                                                                        ? invitation.getTournament()
                                                                                                        .getId()
                                                                                        : ""),
                                                        false);
                                }
                        }
                } else {
                        throw new RuntimeException("Hành động không hợp lệ");
                }

                TournamentInvitation saved = invitationRepository.save(invitation);
                return convertToDTO(saved);
        }

        @Transactional
        public TournamentInvitationDTO createInvitation(Long teamId, Long userId, Long tournamentId) {
                User currentUser = userService.getAuthenticatedUser();

                // Validate team exists
                Team teamToValidate = teamRepository.findById(teamId)
                                .orElseThrow(() -> new NotFoundException("Không tìm thấy đội"));

                // Validate user exists
                User userToInvite = userRepository.findById(userId)
                                .orElseThrow(() -> new NotFoundException("Không tìm thấy người dùng"));

                // CRITICAL: Check if user is still an ACTIVE member of the team
                boolean isActiveMember = teamMemberRepository
                                .findByUserAndTeamAndStatus(userToInvite, teamToValidate,
                                                com.g96.base.enums.TeamMemberStatus.ACTIVE)
                                .isPresent();

                if (!isActiveMember) {
                        throw new RuntimeException(
                                        "Không thể gửi lời mời: Người dùng không còn là thành viên của đội");
                }

                // OPTION C VALIDATION: Check if user already ACCEPTED another team for this
                // tournament
                List<TournamentInvitation> userAcceptedInvitations = invitationRepository
                                .findPendingInvitationsByUserId(userId) // This gets all user invitations
                                .stream()
                                .filter(inv -> inv.getStatus() == InvitationStatus.ACCEPTED &&
                                                inv.getTournament() != null &&
                                                inv.getTournament().getId().equals(tournamentId) &&
                                                !inv.getTeam().getId().equals(teamId))
                                .collect(Collectors.toList());

                // Check if there's an existing invitation (any status)
                TournamentInvitation existingInvitation = invitationRepository
                                .findByTeamIdAndUserIdAndTournamentId(teamId, userId, tournamentId);

                // If user already ACCEPTED another team for this tournament, auto-reject this
                // invitation
                if (!userAcceptedInvitations.isEmpty()) {
                        if (existingInvitation != null) {
                                // Update existing invitation to REJECTED
                                existingInvitation.setStatus(InvitationStatus.REJECTED);
                                existingInvitation.setSentDate(LocalDateTime.now());
                                existingInvitation.setInvitedBy(currentUser.getEmail());
                                TournamentInvitation saved = invitationRepository.save(existingInvitation);
                                return convertToDTO(saved);
                        } else {
                                Team team = teamRepository.findById(teamId)
                                                .orElseThrow(() -> new NotFoundException("Không tìm thấy đội"));
                                Tournament tournament = tournamentRepository.findById(tournamentId)
                                                .orElseThrow(() -> new NotFoundException("Không tìm thấy giải đấu"));
                                User user = userRepository.findById(userId)
                                                .orElseThrow(() -> new NotFoundException("Không tìm thấy người dùng"));

                                TournamentInvitation newInvitation = TournamentInvitation.builder()
                                                .team(team)
                                                .user(user)
                                                .tournament(tournament)
                                                .status(InvitationStatus.REJECTED)
                                                .sentDate(LocalDateTime.now())
                                                .expiredDate(LocalDateTime.now().plusDays(7))
                                                .invitedBy(currentUser.getEmail())
                                                .build();

                                TournamentInvitation saved = invitationRepository.save(newInvitation);

                                // Note: Captain will see this as rejected - they can understand user is
                                // committed elsewhere
                                return convertToDTO(saved);
                        }
                }

                // If invitation already exists with PENDING or ACCEPTED status, throw error
                if (existingInvitation != null) {
                        InvitationStatus status = existingInvitation.getStatus();

                        if (status == InvitationStatus.PENDING) {
                                throw new RuntimeException("Đã có lời mời đang chờ người dùng này phản hồi");
                        }

                        if (status == InvitationStatus.ACCEPTED) {
                                throw new RuntimeException("Người dùng này đã chấp nhận lời mời rồi");
                        }

                        // If invitation exists but was REJECTED or EXPIRED, reuse it
                        if (status == InvitationStatus.REJECTED || status == InvitationStatus.EXPIRED) {
                                // Determine new status
                                boolean isCurrentUser = Objects.equals(currentUser.getId(), userId);
                                InvitationStatus newStatus = isCurrentUser ? InvitationStatus.ACCEPTED
                                                : InvitationStatus.PENDING;

                                // Update existing invitation
                                existingInvitation.setStatus(newStatus);
                                existingInvitation.setSentDate(LocalDateTime.now());
                                existingInvitation.setExpiredDate(LocalDateTime.now().plusDays(7));
                                existingInvitation.setInvitedBy(currentUser.getEmail());

                                TournamentInvitation saved = invitationRepository.save(existingInvitation);

                                // Send notification if status is pending
                                if (newStatus == InvitationStatus.PENDING) {
                                        Team team = existingInvitation.getTeam();
                                        Tournament tournament = existingInvitation.getTournament();
                                        User user = existingInvitation.getUser();

                                        java.util.Map<String, Object> vars = new java.util.HashMap<>();
                                        vars.put("captainName", currentUser.getName());
                                        vars.put("tournamentName", tournament.getTitle());
                                        java.util.Map<String, Object> data = new java.util.HashMap<>();
                                        data.put("inviteId", saved.getId());
                                        data.put("teamId", team.getId());
                                        data.put("tournamentId", tournament.getId());
                                        data.put("status", saved.getStatus().name());
                                        data.put("type", "TOURNAMENT_INVITE");
                                        notificationService.send(user.getId(), "TOURNAMENT_INVITE", vars, data,
                                                        "/tournaments/" + tournament.getId(), false);
                                }

                                return convertToDTO(saved);
                        }
                }

                // No existing invitation found, create new one
                Team team = teamRepository.findById(teamId)
                                .orElseThrow(() -> new NotFoundException("Không tìm thấy đội"));

                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new NotFoundException("Không tìm thấy người dùng"));

                Tournament tournament = tournamentRepository.findById(tournamentId)
                                .orElseThrow(() -> new NotFoundException("Không tìm thấy giải đấu"));

                // Kiểm tra xem user có phải là người đang gửi invitation (team leader) không
                boolean isCurrentUser = Objects.equals(currentUser.getId(), userId);
                InvitationStatus initialStatus = isCurrentUser ? InvitationStatus.ACCEPTED : InvitationStatus.PENDING;

                TournamentInvitation invitation = TournamentInvitation.builder()
                                .team(team)
                                .user(user)
                                .tournament(tournament)
                                .status(initialStatus)
                                .sentDate(LocalDateTime.now())
                                .expiredDate(LocalDateTime.now().plusDays(7))
                                .invitedBy(currentUser.getEmail())
                                .build();

                TournamentInvitation saved = invitationRepository.save(invitation);

                // Send notification to target user if status is pending and user != inviter
                if (initialStatus == InvitationStatus.PENDING) {
                        java.util.Map<String, Object> vars = new java.util.HashMap<>();
                        vars.put("captainName", currentUser.getName());
                        vars.put("tournamentName", tournament.getTitle());
                        java.util.Map<String, Object> data = new java.util.HashMap<>();
                        data.put("inviteId", saved.getId());
                        data.put("teamId", team.getId());
                        data.put("tournamentId", tournament.getId());
                        data.put("status", saved.getStatus().name());
                        data.put("type", "TOURNAMENT_INVITE");
                        notificationService.send(user.getId(), "TOURNAMENT_INVITE", vars, data,
                                        "/tournaments/" + tournament.getId(), false);
                }

                return convertToDTO(saved);
        }

        private TournamentInvitationDTO convertToDTO(TournamentInvitation invitation) {
                return TournamentInvitationDTO.builder()
                                .id(invitation.getId())
                                .teamId(invitation.getTeam().getId())
                                .teamName(invitation.getTeam().getName())
                                .tournamentId(invitation.getTournament() != null ? invitation.getTournament().getId()
                                                : null)
                                .tournamentName(invitation.getTournament() != null
                                                ? invitation.getTournament().getTitle()
                                                : null)
                                .userId(invitation.getUser().getId())
                                .userName(invitation.getUser().getName())
                                .status(invitation.getStatus().name())
                                .sentDate(invitation.getSentDate())
                                .expiredDate(invitation.getExpiredDate())
                                .invitedBy(invitation.getInvitedBy() != null ? invitation.getInvitedBy() : null)
                                .build();
        }

        @Transactional
        public void cancelInvitation(Long invitationId) {
                TournamentInvitation invitation = invitationRepository.findById(invitationId)
                                .orElseThrow(() -> new NotFoundException("Không tìm thấy lời mời"));

                if (invitation.getStatus() != InvitationStatus.PENDING) {
                        throw new RuntimeException("Chỉ có thể hủy lời mời đang chờ phản hồi");
                }

                invitation.setStatus(InvitationStatus.EXPIRED);
                invitationRepository.save(invitation);
        }
}
