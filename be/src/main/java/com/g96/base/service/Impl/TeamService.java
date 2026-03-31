package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.config.TeamProperties;
import com.g96.base.dto.EligibleResponse;
import com.g96.base.dto.MyTeamListDTO;
import com.g96.base.dto.MyTeamMemberDTO;
import com.g96.base.dto.SentInvitationDTO;
import com.g96.base.dto.TeamCurrentTournamentDTO;
import com.g96.base.dto.TeamDTO;
import com.g96.base.dto.TeamDetailDTO;
import com.g96.base.dto.TeamEligibilityOverviewDTO;
import com.g96.base.dto.TeamHistoryDTO;
import com.g96.base.dto.TeamInvitationDetailDTO;
import com.g96.base.dto.TeamInviteDTO;
import com.g96.base.dto.TeamInviteHistoryDTO;
import com.g96.base.dto.TeamMemberEligibilityDTO;
import com.g96.base.dto.UpcomingMatchDTO;
import com.g96.base.dto.UpdateTeamInfoDTO;
import com.g96.base.dto.UpdateTeamRolesDTO;
import com.g96.base.enums.InviteStatus;
import com.g96.base.enums.TeamMemberRole;
import com.g96.base.enums.TeamMemberStatus;
import com.g96.base.enums.TeamStatus;
import com.g96.base.dto.RosterMemberDTO;
import com.g96.base.exception.ConflictException;
import com.g96.base.exception.ForbiddenException;
import com.g96.base.exception.NotFoundException;
import com.g96.base.mapper.TeamInviteMapper;
import com.g96.base.mapper.TeamMapper;
import com.g96.base.model.Ban;
import com.g96.base.model.MatchSchedule;
import com.g96.base.model.Team;
import com.g96.base.model.TeamInvite;
import com.g96.base.model.TeamMember;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentInvitation;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRoster;
import com.g96.base.model.TournamentTeamRecruiting;
import com.g96.base.model.User;
import com.g96.base.repository.BanRepository;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.TeamInviteRepository;
import com.g96.base.repository.TeamMemberRepository;
import com.g96.base.repository.TeamRepository;
import com.g96.base.repository.TournamentInvitationRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.repository.TournamentTeamRecruitingRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IEligibilityService;
import com.g96.base.service.IMailService;
import com.g96.base.service.ITeamService;
import com.g96.base.enums.TournamentStatus;

@Service
public class TeamService implements ITeamService {

    private final BanRepository banRepository;

    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final TeamInviteRepository teamInviteRepository;
    private final UserRepository userRepository;
    private final TeamMapper teamMapper;
    private final TeamProperties teamProperties;
    private final IMailService mailService;
    private final TournamentRegistrationRepository registrationRepository;
    private final TournamentRosterRepository tournamentRosterRepository;
    private final TeamInviteMapper teamInviteMapper;
    private final IEligibilityService eligibilityService;
    private final TournamentRepository tournamentRepository;
    private final TournamentInvitationRepository tournamentInvitationRepository;
    private final TournamentRegistrationRepository tournamentRegistrationRepository;
    private final com.g96.base.service.INotificationService notificationService;
    private final com.g96.base.repository.JoinTeamRequestRepository joinTeamRequestRepository;
    private final MatchRepository matchRepository;
    private final TournamentTeamRecruitingRepository tournamentTeamRecruitingRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public TeamService(TeamRepository teamRepository, TeamMemberRepository teamMemberRepository,
            TeamInviteRepository teamInviteRepository, UserRepository userRepository,
            TeamMapper teamMapper, TeamProperties teamProperties,
            IMailService mailService, TournamentRegistrationRepository registrationRepository,
            TournamentRosterRepository tournamentRosterRepository, BanRepository banRepository,
            TeamInviteMapper teamInviteMapper,
            IEligibilityService eligibilityService,
            TournamentRepository tournamentRepository,
            TournamentInvitationRepository tournamentInvitationRepository,
            TournamentRegistrationRepository tournamentRegistrationRepository,
            com.g96.base.service.INotificationService notificationService,
            com.g96.base.repository.JoinTeamRequestRepository joinTeamRequestRepository,
            MatchRepository matchRepository,
            TournamentTeamRecruitingRepository tournamentTeamRecruitingRepository,
            SimpMessagingTemplate messagingTemplate) {
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.teamInviteRepository = teamInviteRepository;
        this.tournamentInvitationRepository = tournamentInvitationRepository;
        this.userRepository = userRepository;
        this.teamMapper = teamMapper;
        this.teamProperties = teamProperties;
        this.mailService = mailService;
        this.registrationRepository = registrationRepository;
        this.tournamentRosterRepository = tournamentRosterRepository;
        this.banRepository = banRepository;
        this.teamInviteMapper = teamInviteMapper;
        this.eligibilityService = eligibilityService;
        this.tournamentRepository = tournamentRepository;
        this.tournamentRegistrationRepository = tournamentRegistrationRepository;
        this.notificationService = notificationService;
        this.joinTeamRequestRepository = joinTeamRequestRepository;
        this.matchRepository = matchRepository;
        this.tournamentTeamRecruitingRepository = tournamentTeamRecruitingRepository;
        this.messagingTemplate = messagingTemplate;
    }

    private String invitationsTopic(Long teamId, Long tournamentId) {
        return "/topic/teams/" + teamId + "/tournaments/" + tournamentId + "/invitations";
    }

    private String eligibilityTopic(Long teamId, Long tournamentId) {
        return "/topic/teams/" + teamId + "/tournaments/" + tournamentId + "/eligibility";
    }

    private String detailsTopic(Long teamId, Long tournamentId) {
        return "/topic/teams/" + teamId + "/tournaments/" + tournamentId + "/details";
    }

    private void publishInvitations(Long teamId, Long tournamentId) {
        if (tournamentId == null)
            return;
        List<TeamInvite> invites = teamInviteRepository.findByTeamAndTournamentIdAndStatus(
                teamRepository.findById(teamId).orElse(null), tournamentId, InviteStatus.PENDING);
        List<SentInvitationDTO> payload = invites.stream().map(inv -> {
            User invitedUser = userRepository.findByEmail(inv.getEmail());
            Long daysUntilExpiration = null;
            if (inv.getStatus() == InviteStatus.PENDING && inv.getExpiredAt() != null) {
                LocalDateTime now = LocalDateTime.now();
                daysUntilExpiration = inv.getExpiredAt().isAfter(now)
                        ? java.time.Duration.between(now, inv.getExpiredAt()).toDays()
                        : 0L;
            }
            return SentInvitationDTO.builder()
                    .id(inv.getId())
                    .email(inv.getEmail())
                    .userName(invitedUser != null ? invitedUser.getName() : null)
                    .avatarUrl(invitedUser != null ? invitedUser.getAvatarUrl() : null)
                    .status(inv.getStatus())
                    .createdAt(inv.getCreatedAt())
                    .expiredAt(inv.getExpiredAt())
                    .daysUntilExpiration(daysUntilExpiration)
                    .playerId(invitedUser != null ? invitedUser.getId() : null)
                    .build();
        }).collect(java.util.stream.Collectors.toList());
        messagingTemplate.convertAndSend(invitationsTopic(teamId, tournamentId), payload);
    }

    private void publishEligibility(Long teamId, Long tournamentId) {
        if (tournamentId == null)
            return;
        com.g96.base.dto.TeamMemberEligibilityDTO dto = getTeamMemberEligibility(teamId, tournamentId);
        messagingTemplate.convertAndSend(eligibilityTopic(teamId, tournamentId), dto);
    }

    private void publishTeamDetails(Long teamId, Long tournamentId) {
        TeamDetailDTO dto = getTeamDetails(teamId, tournamentId);
        messagingTemplate.convertAndSend(detailsTopic(teamId, tournamentId), dto);
    }

    @Override
    public TeamDTO getMyTeam(User user) {
        TeamMember teamMember = teamMemberRepository.findByUserAndStatus(user, TeamMemberStatus.ACTIVE)
                .orElse(null);
        return teamMember != null ? teamMapper.toDTO(teamMember.getTeam()) : null;
    }

    @Override
    public List<MyTeamListDTO> getMyTeams(User user) {
        List<TeamMember> myMemberships = teamMemberRepository.findAllByUserAndStatus(user,
                TeamMemberStatus.ACTIVE);
        return myMemberships.stream()
                .map(tm -> tm.getTeam())
                .distinct()
                .filter(team -> TeamStatus.ACTIVE.equals(team.getStatus()))
                .map(team -> {
                    MyTeamListDTO dto = new MyTeamListDTO();
                    dto.setId(team.getId());
                    dto.setTeamName(team.getName());
                    dto.setTeamLogo(team.getLogoUrl());

                    TeamMember currentUserMembership = teamMemberRepository
                            .findByUserAndTeamAndStatus(user, team, TeamMemberStatus.ACTIVE)
                            .orElse(null);
                    if (currentUserMembership != null) {
                        dto.setRole(currentUserMembership.getRole().getValue());
                    }

                    List<TeamMember> allActiveMembers = teamMemberRepository
                            .findAllByTeamAndStatus(team, TeamMemberStatus.ACTIVE);

                    // Filter members who are not banned (isAccountNonLocked = true)
                    List<TeamMember> validMembers = allActiveMembers.stream()
                            .filter(member -> member.getUser() != null && member.getUser().isAccountNonLocked())
                            .collect(Collectors.toList());

                    // Calculate team status: ready if >= 5 valid members
                    String teamStatus = validMembers.size() >= 5 ? "ready" : "not_ready";
                    dto.setTeamStatus(teamStatus);
                    dto.setMemberCount(validMembers.size());

                    List<MyTeamMemberDTO> members = allActiveMembers
                            .stream()
                            .map(member -> {
                                MyTeamMemberDTO m = new MyTeamMemberDTO();
                                m.setId(member.getUser().getId());
                                m.setName(member.getUser().getName());
                                m.setAvatar(member.getUser().getAvatarUrl());
                                m.setRole(member.getRole().getValue());
                                m.setEmail(member.getUser().getEmail());
                                return m;
                            }).collect(java.util.stream.Collectors.toList());
                    dto.setMembers(members);
                    return dto;
                })
                .collect(java.util.stream.Collectors.toList());
    }

    @Override
    @Transactional
    public TeamDTO createTeam(TeamDTO teamDTO, User user) {
        Team team = teamMapper.toEntity(teamDTO);
        team.setCreatedBy(user);
        team.setCreatedAt(LocalDateTime.now());
        team.setStatus(TeamStatus.ACTIVE);
        team.setMaxMember(teamProperties.getMaxMembers());
        team = teamRepository.save(team);

        TeamMember teamMember = new TeamMember();
        teamMember.setTeam(team);
        teamMember.setUser(user);
        teamMember.setRole(TeamMemberRole.LEADER);
        teamMember.setJoinedAt(LocalDateTime.now());
        teamMember.setStatus(TeamMemberStatus.ACTIVE);
        teamMemberRepository.save(teamMember);

        if (teamDTO.getInviteEmails() != null && !teamDTO.getInviteEmails().isEmpty()) {
            for (String email : teamDTO.getInviteEmails()) {
                try {
                    sendInvitationToEmail(email, team, user);
                } catch (Exception e) {
                }
            }
        }

        return teamMapper.toDTO(team);
    }

    private void validateInvitee(String email) {
        User invitee = userRepository.findByEmail(email);
        if (invitee == null) {
            throw new NotFoundException("Không tìm thấy người dùng với email này");
        }
    }

    private void validateDuplicateInvitation(String email, Team team) {
        List<TeamInvite> existingInvites = teamInviteRepository.findAllByEmailAndStatus(email, InviteStatus.PENDING);
        boolean hasInviteForThisTeam = existingInvites.stream()
                .anyMatch(invite -> invite.getTeam().getId().equals(team.getId()));
        if (hasInviteForThisTeam) {
            throw new ForbiddenException("Người dùng này đã có lời mời đang chờ xử lý");
        }

        User invitee = userRepository.findByEmail(email);
        if (invitee != null) {
            TeamMember existingMembership = teamMemberRepository
                    .findByUserAndTeamAndStatus(invitee, team, TeamMemberStatus.ACTIVE)
                    .orElse(null);
            if (existingMembership != null) {
                throw new ForbiddenException("Người dùng này đã là thành viên của đội");
            }
        }
    }

    private TeamMemberRole determineRoleForNewMember(Team team) {
        List<TeamMember> currentMembers = teamMemberRepository.findAllByTeamAndStatus(team,
                TeamMemberStatus.ACTIVE);

        long officialCount = currentMembers.stream()
                .filter(member -> member.getRole() == TeamMemberRole.OFFICIAL)
                .count();
        long reserveCount = currentMembers.stream()
                .filter(member -> member.getRole() == TeamMemberRole.RESERVE)
                .count();

        if (officialCount < 4) {
            return TeamMemberRole.OFFICIAL;
        } else if (reserveCount < 2) {
            return TeamMemberRole.RESERVE;
        } else {
            throw new ForbiddenException("Đội đã đủ thành viên (4 chính thức + 2 dự bị)");
        }
    }

    private void validateTeamMemberLimit(Team team) {
        long currentMemberCount = teamMemberRepository.findAllByTeamAndStatus(team, TeamMemberStatus.ACTIVE)
                .size();
        if (currentMemberCount >= team.getMaxMember()) {
            throw new ForbiddenException("Đội đã đạt giới hạn thành viên tối đa (" + team.getMaxMember() + ")");
        }
    }

    private TeamInvite createInvitation(String email, Team team, User inviter) {
        TeamInvite invite = new TeamInvite();
        invite.setTeam(team);
        invite.setEmail(email);
        invite.setInvitedBy(inviter);
        invite.setStatus(InviteStatus.PENDING);
        invite.setCreatedAt(LocalDateTime.now());
        invite.setExpiredAt(LocalDateTime.now().plusDays(7));
        return teamInviteRepository.save(invite);
    }

    private void sendInvitationEmail(String email, Team team, User inviter) {
        String[] to = { email };
        String subject = "Team Invitation - " + team.getName();

        Map<String, Object> templateVariables = new HashMap<>();
        templateVariables.put("teamName", team.getName());
        templateVariables.put("inviterName", inviter.getName());

        mailService.sendTemplateEmail(
                to,
                subject,
                "email/team-invitation",
                templateVariables,
                null);
    }

    private void sendInvitationToEmail(String email, Team team, User inviter) {
        validateInvitee(email);
        validateDuplicateInvitation(email, team);
        validateTeamMemberLimit(team);
        TeamInvite invite = createInvitation(email, team, inviter);
        sendInvitationEmail(email, team, inviter);

        // Gửi notification web nếu người nhận đã có tài khoản
        User inviteeUser = userRepository.findByEmail(email);
        if (inviteeUser != null) {
            Map<String, Object> vars = new HashMap<>();
            vars.put("captainName", inviter.getName());
            vars.put("teamName", team.getName());
            Map<String, Object> data = new HashMap<>();
            data.put("inviteId", invite.getId());
            data.put("teamId", team.getId());
            data.put("teamName", team.getName());
            data.put("status", invite.getStatus().name());
            data.put("type", "TEAM_INVITE");
            // Action URL: tab lời mời trong user profile
            notificationService.send(inviteeUser.getId(), "TEAM_INVITE", vars, data,
                    "/user-profile?tab=team&view=invites", false);
        }
    }

    @Override
    @Transactional
    public void inviteMember(TeamInviteDTO inviteDTO, User user) {
        Team team = teamRepository.findById(inviteDTO.getTeamId())
                .orElseThrow(() -> new NotFoundException("Team not found"));

        TeamMember teamMember = teamMemberRepository
                .findByUserAndTeamAndStatus(user, team, TeamMemberStatus.ACTIVE)
                .orElseThrow(() -> new ForbiddenException("You are not a member of this team"));
        if (!teamMember.getRole().equals(TeamMemberRole.LEADER)) {
            throw new ForbiddenException("Only team leader can invite members");
        }
        sendInvitationToEmail(inviteDTO.getEmail(), team, user);
    }

    @Override
    @Transactional
    public void respondToInvitation(Long inviteId, String action, User user) {
        // 1. Tìm lời mời
        TeamInvite invite = teamInviteRepository.findById(inviteId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy lời mời"));

        // 2. Validate (Kiểm tra điều kiện)
        if (!invite.getEmail().equals(user.getEmail())) {
            throw new ForbiddenException("Lời mời này không dành cho bạn");
        }
        if (invite.getStatus() != InviteStatus.PENDING) {
            throw new ForbiddenException("Lời mời này không còn hiệu lực");
        }
        if (invite.getExpiredAt().isBefore(LocalDateTime.now())) {
            throw new ForbiddenException("Lời mời đã hết hạn");
        }

        // 3. Xử lý hành động
        if ("accept".equalsIgnoreCase(action)) {
            handleAcceptInvitation(invite, user);
        } else if ("decline".equalsIgnoreCase(action)) {
            handleDeclineInvitation(invite, user);
        } else {
            throw new IllegalArgumentException("Hành động không hợp lệ: " + action);
        }

        // 4. Cập nhật trạng thái lời mời vào DB
        teamInviteRepository.save(invite);

        // Publish realtime updates for invitations and eligibility/details
        Long teamId = invite.getTeam().getId();
        Long tournamentId = invite.getTournament() != null ? invite.getTournament().getId() : null;
        publishInvitations(teamId, tournamentId);
        publishEligibility(teamId, tournamentId);
        publishTeamDetails(teamId, tournamentId);
    }

    // Hàm xử lý logic CHẤP NHẬN
    private void handleAcceptInvitation(TeamInvite invite, User user) {
        // Kiểm tra xem user đã từng là thành viên của team chưa
        Optional<TeamMember> existingMemberOpt = teamMemberRepository.findByTeamAndUser(invite.getTeam(), user);

        TeamMember memberToSave;

        if (existingMemberOpt.isPresent()) {
            memberToSave = existingMemberOpt.get();

            if (memberToSave.getStatus() == TeamMemberStatus.ACTIVE) {
            }
        } else {
            memberToSave = new TeamMember();
            memberToSave.setTeam(invite.getTeam());
            memberToSave.setUser(user);
        }

        TeamMemberRole assignedRole = determineRoleForNewMember(invite.getTeam());
        memberToSave.setRole(assignedRole);
        memberToSave.setJoinedAt(LocalDateTime.now());
        memberToSave.setStatus(TeamMemberStatus.ACTIVE);

        teamMemberRepository.save(memberToSave);

        invite.setStatus(InviteStatus.ACCEPTED);

        sendNotificationToInviter(invite, user, "ACCEPTED", "TEAM_INVITE_ACCEPTED");
        notificationService.updateInvitationStatus(user.getId(), invite.getId(), "TEAM_INVITE", "ACCEPTED");

        Long teamId = invite.getTeam().getId();
        Long tournamentId = invite.getTournament() != null ? invite.getTournament().getId() : null;
        publishInvitations(teamId, tournamentId);
        publishEligibility(teamId, tournamentId);
        publishTeamDetails(teamId, tournamentId);
    }

    private void handleDeclineInvitation(TeamInvite invite, User user) {
        invite.setStatus(InviteStatus.DECLINED);

        sendNotificationToInviter(invite, user, "DECLINED", "TEAM_INVITE_DECLINED");
        notificationService.updateInvitationStatus(user.getId(), invite.getId(), "TEAM_INVITE", "DECLINED");

        Long teamId = invite.getTeam().getId();
        Long tournamentId = invite.getTournament() != null ? invite.getTournament().getId() : null;
        publishInvitations(teamId, tournamentId);
        publishEligibility(teamId, tournamentId);
        publishTeamDetails(teamId, tournamentId);
    }

    private void sendNotificationToInviter(TeamInvite invite, User invitee, String status, String notificationType) {
        User inviter = invite.getInvitedBy();
        if (inviter != null) {
            Map<String, Object> vars = new HashMap<>();
            vars.put("inviteeName", invitee.getName());
            vars.put("teamName", invite.getTeam().getName());

            Map<String, Object> data = new HashMap<>();
            data.put("inviteId", invite.getId());
            data.put("teamId", invite.getTeam().getId());
            data.put("status", status);
            data.put("type", notificationType);

            String targetUrl = notificationType.equals("TEAM_INVITE_ACCEPTED")
                    ? "/user-profile?tab=team"
                    : "/user-profile?tab=team";

            notificationService.send(inviter.getId(), notificationType, vars, data, targetUrl, false);
        }
    }

    @Override
    @Transactional
    public void leaveTeam(Long teamId, User user) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy đội"));

        TeamMember teamMember = teamMemberRepository.findByUserAndTeamAndStatus(user, team, TeamMemberStatus.ACTIVE)
                .orElseThrow(() -> new NotFoundException("Bạn không phải là thành viên của đội này"));

        if (teamMember.getRole().equals(TeamMemberRole.LEADER)) {
            throw new ForbiddenException("Đội trưởng không thể rời đội. Hãy chuyển quyền đội trưởng hoặc xóa đội.");
        }

        // Check if user is in any CONFIRMED tournament roster with this team
        // Only block if tournament is still active (not FINISHED or CANCELLED)
        List<TournamentRoster> confirmedRosters = tournamentRosterRepository.findByTeamId(teamId).stream()
                .filter(roster -> java.util.Objects.equals(roster.getUser().getId(), user.getId())
                        && roster.getTournamentRegistration()
                                .getStatus() == TournamentRegistration.RegistrationStatus.CONFIRMED
                        && roster.getTournamentRegistration().getTournament() != null
                        && isActiveTournament(roster.getTournamentRegistration().getTournament().getStatus()))
                .collect(java.util.stream.Collectors.toList());

        if (!confirmedRosters.isEmpty()) {
            throw new ForbiddenException(
                    "Không thể rời đội: Bạn đang tham gia giải đấu với đội này. "
                            + "Vui lòng liên hệ đội trưởng để được xóa khỏi đội.");
        }

        // Also check if user has ACCEPTED any tournament invitation with this team
        // Only block if tournament is still active (not FINISHED or CANCELLED)
        List<TournamentInvitation> acceptedInvitations = tournamentInvitationRepository
                .findAllInvitationsByTeamAndUser(teamId, user.getId()).stream()
                .filter(inv -> inv.getStatus() == TournamentInvitation.InvitationStatus.ACCEPTED
                        && inv.getTournament() != null
                        && isActiveTournament(inv.getTournament().getStatus()))
                .collect(java.util.stream.Collectors.toList());

        if (!acceptedInvitations.isEmpty()) {
            throw new ForbiddenException(
                    "Không thể rời đội: Bạn đã xác nhận tham gia giải đấu với đội này. "
                            + "Vui lòng liên hệ đội trưởng để được xóa khỏi đội.");
        }

        teamMember.setStatus(TeamMemberStatus.LEFT);
        teamMemberRepository.save(teamMember);

        // Emit updated details and eligibility as roster changed
        // TournamentId isn't known here; emit details without tournamentId
        publishTeamDetails(teamId, null);
    }

    /**
     * Check if tournament is still active (not finished or cancelled)
     * Active statuses: UPCOMING, REGISTRATION_OPEN, REGISTRATION_CLOSE, ONGOING
     */
    private boolean isActiveTournament(TournamentStatus status) {
        return status == TournamentStatus.UPCOMING
                || status == TournamentStatus.REGISTRATION_OPEN
                || status == TournamentStatus.REGISTRATION_CLOSE
                || status == TournamentStatus.ONGOING;
    }

    @Override
    @Transactional
    public void deleteTeam(Long teamId, User user) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));

        TeamMember teamMember = teamMemberRepository
                .findByUserAndTeamAndStatus(user, team, TeamMemberStatus.ACTIVE)
                .orElseThrow(() -> new NotFoundException("You are not a member of this team"));

        if (!teamMember.getRole().equals(TeamMemberRole.LEADER)) {
            throw new ForbiddenException("Only team leader can delete the team");
        }

        teamMemberRepository.findAllByTeamAndStatus(team, TeamMemberStatus.ACTIVE)
                .forEach(member -> {
                    member.setStatus(TeamMemberStatus.REMOVED);
                    teamMemberRepository.save(member);
                });

        team.setStatus(TeamStatus.DELETED);
        teamRepository.save(team);
    }

    @Override
    @Transactional
    public void removeMember(Long teamId, Long memberId, User user) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));

        TeamMember requesterMembership = teamMemberRepository
                .findByUserAndTeamAndStatus(user, team, TeamMemberStatus.ACTIVE)
                .orElseThrow(() -> new NotFoundException("You are not a member of this team"));

        if (!requesterMembership.getRole().equals(TeamMemberRole.LEADER)) {
            throw new ForbiddenException("Only team leader can remove members");
        }

        User targetUser = userRepository.findById(memberId)
                .orElseThrow(() -> new NotFoundException("User not found"));

        TeamMember targetMembership = teamMemberRepository
                .findByUserAndTeamAndStatus(targetUser, team, TeamMemberStatus.ACTIVE)
                .orElseThrow(() -> new NotFoundException("User is not a member of this team"));

        if (targetMembership.getRole().equals(TeamMemberRole.LEADER)) {
            throw new ForbiddenException("Cannot remove team leader from the team");
        }

        // Delete ALL tournament invitations for this user in this team (across all
        // tournaments, regardless of status)
        List<TournamentInvitation> allInvitations = tournamentInvitationRepository
                .findAllInvitationsByTeamAndUser(teamId, targetUser.getId());

        if (!allInvitations.isEmpty()) {
            tournamentInvitationRepository.deleteAll(allInvitations);
        }

        targetMembership.setStatus(TeamMemberStatus.REMOVED);
        teamMemberRepository.save(targetMembership);

        publishTeamDetails(teamId, null);
    }

    @Override
    public List<TeamInvitationDetailDTO> getPendingInvitationsDetail(User user) {
        return teamInviteRepository.findAllByEmailAndStatus(user.getEmail(), InviteStatus.PENDING)
                .stream()
                .map(invite -> {
                    TeamInvitationDetailDTO dto = new TeamInvitationDetailDTO();
                    dto.setId(invite.getId());
                    dto.setTeamName(invite.getTeam().getName());
                    dto.setInviter(invite.getInvitedBy().getName());
                    dto.setDate(invite.getCreatedAt());
                    dto.setExpireDate(invite.getExpiredAt());
                    dto.setTeamLogo(invite.getTeam().getLogoUrl());
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void updateTeamMemberRoles(Long teamId, UpdateTeamRolesDTO updateRolesDTO, User user) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));

        TeamMember currentUserMembership = teamMemberRepository
                .findByUserAndTeamAndStatus(user, team, TeamMemberStatus.ACTIVE)
                .orElseThrow(() -> new ForbiddenException("You are not a member of this team"));

        if (!currentUserMembership.getRole().equals(TeamMemberRole.LEADER)) {
            throw new ForbiddenException("Only team leader can update member roles");
        }

        // Get current non-leader members of the team
        teamMemberRepository.findAllByTeamAndStatus(team, TeamMemberStatus.ACTIVE)
                .stream()
                .filter(member -> !member.getRole().equals(TeamMemberRole.LEADER))
                .collect(Collectors.toList());

        for (UpdateTeamRolesDTO.MemberRoleDTO memberRoleUpdate : updateRolesDTO.getMembers()) {
            String roleInput = memberRoleUpdate.getRole().toLowerCase();
            if (!"official".equals(roleInput) && !"reserve".equals(roleInput)) {
                throw new IllegalArgumentException(
                        "Invalid role: " + memberRoleUpdate.getRole() + ". Must be 'official' or 'reserve'");
            }

            TeamMember targetMember = teamMemberRepository
                    .findByUserAndTeamAndStatus(
                            userRepository.findById(memberRoleUpdate.getId())
                                    .orElseThrow(() -> new NotFoundException(
                                            "User not found with id: " + memberRoleUpdate.getId())),
                            team,
                            TeamMemberStatus.ACTIVE)
                    .orElseThrow(() -> new NotFoundException("Team member not found"));

            if (targetMember.getRole().equals(TeamMemberRole.LEADER)) {
                throw new ForbiddenException("Cannot change leader role");
            }

            TeamMemberRole newRole = "official".equalsIgnoreCase(memberRoleUpdate.getRole())
                    ? TeamMemberRole.OFFICIAL
                    : TeamMemberRole.RESERVE;

            if (!targetMember.getRole().equals(newRole)) {
                targetMember.setRole(newRole);
                teamMemberRepository.save(targetMember);
            }
        }

        // check giới hạn số lượng member theo role
        List<TeamMember> updatedMembers = teamMemberRepository.findAllByTeamAndStatus(team, TeamMemberStatus.ACTIVE)
                .stream()
                .filter(member -> !member.getRole().equals(TeamMemberRole.LEADER))
                .collect(Collectors.toList());

        long officialCount = updatedMembers.stream()
                .filter(member -> member.getRole().equals(TeamMemberRole.OFFICIAL))
                .count();
        long reserveCount = updatedMembers.stream()
                .filter(member -> member.getRole().equals(TeamMemberRole.RESERVE))
                .count();

        if (officialCount > 4) {
            throw new ForbiddenException("Cannot have more than 4 official members");
        }
        if (reserveCount > 2) {
            throw new ForbiddenException("Cannot have more than 2 reserve members");
        }
    }

    @Override
    public List<TeamInviteHistoryDTO> getTeamInvitationHistory(Long teamId, User user) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found with id: " + teamId));

        teamMemberRepository.findByUserAndTeamAndStatus(user, team, TeamMemberStatus.ACTIVE)
                .orElseThrow(() -> new ForbiddenException("You are not a member of this team"));

        List<TeamInvite> invitations = teamInviteRepository.findLatestInvitationsByTeamIdGroupByEmail(teamId);

        return invitations.stream()
                .map(invite -> {
                    // Tìm user dựa trên email
                    User invitedUser = userRepository.findByEmail(invite.getEmail());

                    return TeamInviteHistoryDTO.builder()
                            .id(invite.getId())
                            .email(invite.getEmail())
                            .status(invite.getStatus())
                            .createdAt(invite.getCreatedAt())
                            .expiredAt(invite.getExpiredAt())
                            .invitedBy(invite.getInvitedBy().getName())
                            .userName(invitedUser != null ? invitedUser.getName() : null)
                            .avatarUrl(invitedUser != null ? invitedUser.getAvatarUrl() : null)
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<SentInvitationDTO> getSentInvitations(Long teamId, User user) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found with id: " + teamId));

        // Kiểm tra user có phải là leader của team không
        TeamMember teamMember = teamMemberRepository.findByUserAndTeamAndStatus(user, team, TeamMemberStatus.ACTIVE)
                .orElseThrow(() -> new ForbiddenException("You are not a member of this team"));

        if (!teamMember.getRole().equals(TeamMemberRole.LEADER)) {
            throw new ForbiddenException("Only team leader can view sent invitations");
        }

        // Lấy tất cả lời mời không có status ACCEPTED
        List<TeamInvite> invitations = teamInviteRepository.findNonAcceptedInvitationsByTeamId(teamId);

        return invitations.stream()
                .map(invite -> {
                    User invitedUser = userRepository.findByEmail(invite.getEmail());

                    Long daysUntilExpiration = null;
                    if (invite.getStatus() == InviteStatus.PENDING && invite.getExpiredAt() != null) {
                        LocalDateTime now = LocalDateTime.now();
                        if (invite.getExpiredAt().isAfter(now)) {
                            long days = java.time.Duration.between(now, invite.getExpiredAt()).toDays();
                            daysUntilExpiration = days;
                        } else {
                            daysUntilExpiration = 0L;
                        }
                    }

                    return SentInvitationDTO.builder()
                            .id(invite.getId())
                            .email(invite.getEmail())
                            .userName(invitedUser != null ? invitedUser.getName() : null)
                            .avatarUrl(invitedUser != null ? invitedUser.getAvatarUrl() : null)
                            .status(invite.getStatus())
                            .createdAt(invite.getCreatedAt())
                            .expiredAt(invite.getExpiredAt())
                            .daysUntilExpiration(daysUntilExpiration)
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void cancelInvitation(Long inviteId, User user) {
        TeamInvite invite = teamInviteRepository.findById(inviteId)
                .orElseThrow(() -> new NotFoundException("Invitation not found"));

        // Kiểm tra user có phải là leader của team đã gửi lời mời không
        TeamMember teamMember = teamMemberRepository.findByUserAndTeamAndStatus(user, invite.getTeam(),
                TeamMemberStatus.ACTIVE)
                .orElseThrow(() -> new ForbiddenException("You are not a member of this team"));

        if (!teamMember.getRole().equals(TeamMemberRole.LEADER)) {
            throw new ForbiddenException("Only team leader can cancel invitations");
        }

        // Chỉ có thể cancel lời mời đang ở trạng thái PENDING
        if (!invite.getStatus().equals(InviteStatus.PENDING)) {
            throw new ForbiddenException("Can only cancel pending invitations");
        }

        // Cập nhật status sang CANCELLED
        invite.setStatus(InviteStatus.CANCELLED);
        teamInviteRepository.save(invite);

        Long teamId = invite.getTeam().getId();
        Long tournamentId = invite.getTournament() != null ? invite.getTournament().getId() : null;
        publishInvitations(teamId, tournamentId);
        publishEligibility(teamId, tournamentId);
        publishTeamDetails(teamId, tournamentId);
    }

    public TeamDetailDTO getTeamDetails(Long teamId, Long tournamentId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));
        List<TeamMember> activeMembers = teamMemberRepository.findAllByTeamAndStatus(team, TeamMemberStatus.ACTIVE);

        TeamDetailDTO dto = teamMapper.toTeamDetailDTO(team, activeMembers);
        long officialCount = activeMembers.stream()
                .filter(member -> member.getRole() == TeamMemberRole.OFFICIAL)
                .count();
        boolean hasLeader = activeMembers.stream()
                .anyMatch(member -> member.getRole() == TeamMemberRole.LEADER);

        dto.setOfficialCount((int) officialCount);
        dto.setHasLeader(hasLeader);

        // Nếu có tournamentId, lấy thông tin tuyển thành viên từ
        // TournamentTeamRecruiting
        if (tournamentId != null) {
            // Find recruiting info by teamId and tournamentId
            TournamentTeamRecruiting recruiting = tournamentTeamRecruitingRepository
                    .findByTournamentIdAndTeamId(tournamentId, teamId)
                    .orElse(null);

            if (recruiting != null) {
                // Trạng thái tuyển dụng
                dto.setRecruiting(Boolean.TRUE.equals(recruiting.getIsRecruiting()));

                // Vị trí cần tuyển và mô tả
                dto.setPositionsNeeded(recruiting.getPositionsNeeded());
                dto.setRecruitmentMessage(recruiting.getDescription());
            } else {
                // Nếu chưa có record recruiting, mặc định là không tuyển
                dto.setRecruiting(false);
            }
        }
        return dto;
    }

    @Override
    public void cancelInvite(Long inviteId, User currentUser) {
        TeamInvite invite = teamInviteRepository.findById(inviteId)
                .orElseThrow(() -> new NotFoundException("Invitation not found"));
        // Verify the current user is the leader of the team that sent the invite
        findTeamAndVerifyLeader(invite.getTeam().getId(), currentUser);

        if (invite.getStatus() != InviteStatus.PENDING) {
            throw new ForbiddenException("Can only cancel a pending invitation.");
        }

        invite.setStatus(InviteStatus.CANCELLED);
        teamInviteRepository.save(invite);
    }

    @Override
    public void transferLeadership(Long teamId, Long newLeaderUserId, User currentUser) {
        Team team = findTeamAndVerifyLeader(teamId, currentUser);

        User newLeaderUser = userRepository.findById(newLeaderUserId)
                .orElseThrow(() -> new NotFoundException("New leader user not found"));

        TeamMember currentLeaderMember = teamMemberRepository.findByTeamAndUser(team, currentUser).get(); // We know it
                                                                                                          // exists from
                                                                                                          // the check
                                                                                                          // above
        TeamMember newLeaderMember = teamMemberRepository.findByTeamAndUser(team, newLeaderUser)
                .orElseThrow(() -> new NotFoundException("Target member not found in this team"));

        if (newLeaderMember.getRole() != TeamMemberRole.OFFICIAL) {
            throw new IllegalArgumentException("Leadership can only be transferred to an official member.");
        }

        currentLeaderMember.setRole(TeamMemberRole.OFFICIAL);
        newLeaderMember.setRole(TeamMemberRole.LEADER);

        teamMemberRepository.save(currentLeaderMember);
        teamMemberRepository.save(newLeaderMember);
    }

    private Team findTeamAndVerifyLeader(Long teamId, User user) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));
        teamMemberRepository.findByTeamAndUserAndStatus(team, user, TeamMemberStatus.ACTIVE)
                .filter(member -> member.getRole() == TeamMemberRole.LEADER)
                .orElseThrow(() -> new ForbiddenException("Hành động này chỉ dành cho đội trưởng."));
        return team;
    }

    @Override
    public void updateTeamInfo(Long teamId, UpdateTeamInfoDTO dto, User currentUser) {
        Team team = findTeamAndVerifyLeader(teamId, currentUser); // Xác thực quyền
        if (dto.getName() != null && !dto.getName().isBlank()) {
            team.setName(dto.getName());
        }
        if (dto.getLogoUrl() != null) {
            team.setLogoUrl(dto.getLogoUrl());
        }
        teamRepository.save(team);
    }

    @Override
    public void inviteMemberToTournament(Long teamId, Long tournamentId, Long targetUserId, User currentUser) {
        Team team = findTeamAndVerifyLeader(teamId, currentUser);
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Giải đấu không tồn tại"));

        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new NotFoundException("Người chơi không tồn tại"));

        if (banRepository.existsByUserIdAndStatusEquals(targetUserId, Ban.BanStatus.ACTIVE)) {
            throw new ForbiddenException("Người chơi đang bị cấm.");
        }

        if (!targetUser.isEnabled()) {
            throw new ForbiddenException("Tài khoản người chơi chưa được kích hoạt.");
        }
        if (tournamentRegistrationRepository.isUserAlreadyInAnyTeamForTournament(tournament.getId(), targetUserId)) {
            throw new ConflictException("Người chơi đã tham gia giải đấu này với một đội khác.");
        }

        if (tournamentRosterRepository.existsInActiveRosterForTournament(targetUser, tournament)) {
            throw new ConflictException("Người chơi đã tham gia giải đấu này với một đội khác.");
        }

        if (teamMemberRepository.existsByTeamAndUserAndStatus(team, targetUser, TeamMemberStatus.ACTIVE)) {
            throw new ConflictException("Thành viên này đã là một phần của đội");
        }

        if (teamInviteRepository.existsByTeamAndEmailAndTournamentAndStatus(
                team, targetUser.getEmail(), tournament, InviteStatus.PENDING)) {
            throw new ConflictException("Bạn đã mời thành viên này rồi hãy chờ họ phản hồi");
        }

        long currentMemberCount = teamMemberRepository.countByTeamAndStatus(team, TeamMemberStatus.ACTIVE);
        if (currentMemberCount >= team.getMaxMember()) {
            throw new ConflictException("Đội đã đủ thành viên.");
        }

        List<TeamInvite> existingInvites = teamInviteRepository.findByTeamAndTournamentIdAndStatus(
                team, tournamentId, InviteStatus.DECLINED);
        TeamInvite existingInvite = existingInvites.stream()
                .filter(inv -> inv.getEmail().equals(targetUser.getEmail()))
                .findFirst()
                .orElse(null);

        // Also check for CANCELLED and EXPIRED
        if (existingInvite == null) {
            existingInvites = teamInviteRepository.findByTeamAndTournamentIdAndStatus(
                    team, tournamentId, InviteStatus.CANCELLED);
            existingInvite = existingInvites.stream()
                    .filter(inv -> inv.getEmail().equals(targetUser.getEmail()))
                    .findFirst()
                    .orElse(null);
        }

        if (existingInvite == null) {
            existingInvites = teamInviteRepository.findByTeamAndTournamentIdAndStatus(
                    team, tournamentId, InviteStatus.EXPIRED);
            existingInvite = existingInvites.stream()
                    .filter(inv -> inv.getEmail().equals(targetUser.getEmail()))
                    .findFirst()
                    .orElse(null);
        }

        TeamInvite invite;
        if (existingInvite != null) {
            // Reuse existing invite - update status and timestamps
            existingInvite.setStatus(InviteStatus.PENDING);
            existingInvite.setCreatedAt(LocalDateTime.now());
            existingInvite.setExpiredAt(LocalDateTime.now().plusDays(3));
            existingInvite.setInvitedBy(currentUser);
            invite = teamInviteRepository.save(existingInvite);
        } else {
            // Create new invite
            invite = new TeamInvite();
            invite.setTeam(team);
            invite.setEmail(targetUser.getEmail());
            invite.setInvitedBy(currentUser);
            invite.setTournament(tournament);
            invite.setStatus(InviteStatus.PENDING);
            invite.setCreatedAt(LocalDateTime.now());
            invite.setExpiredAt(LocalDateTime.now().plusDays(3));
            invite = teamInviteRepository.save(invite);
        }

        sendInvitationEmail(targetUser.getEmail(), team, currentUser);

        publishInvitations(teamId, tournamentId);
        publishEligibility(teamId, tournamentId);
        publishTeamDetails(teamId, tournamentId);
    }

    @Override
    public List<SentInvitationDTO> getSentInvites(Long teamId, Long tournamentId, User currentUser) {
        Team team = findTeamAndVerifyLeader(teamId, currentUser);

        if (tournamentId == null) {
            throw new IllegalArgumentException("Tournament ID is required for this context.");
        }

        List<TeamInvite> invites = teamInviteRepository.findByTeamAndTournamentIdAndStatus(
                team,
                tournamentId,
                InviteStatus.PENDING);

        return invites.stream()
                .map(invite -> {
                    User invitedUser = userRepository.findByEmail(invite.getEmail());

                    Long daysUntilExpiration = null;
                    if (invite.getStatus() == InviteStatus.PENDING && invite.getExpiredAt() != null) {
                        LocalDateTime now = LocalDateTime.now();
                        if (invite.getExpiredAt().isAfter(now)) {
                            long days = java.time.Duration.between(now, invite.getExpiredAt()).toDays();
                            daysUntilExpiration = days;
                        } else {
                            daysUntilExpiration = 0L;
                        }
                    }

                    return SentInvitationDTO.builder()
                            .id(invite.getId())
                            .email(invite.getEmail())
                            .userName(invitedUser != null ? invitedUser.getName() : null)
                            .avatarUrl(invitedUser != null ? invitedUser.getAvatarUrl() : null)
                            .status(invite.getStatus())
                            .createdAt(invite.getCreatedAt())
                            .expiredAt(invite.getExpiredAt())
                            .daysUntilExpiration(daysUntilExpiration)
                            .playerId(invitedUser != null ? invitedUser.getId() : null)
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<TeamEligibilityOverviewDTO> getMyTeamsEligibility(User user, Long tournamentId) {
        List<TeamMember> leaderMemberships = teamMemberRepository.findAllByUserAndStatus(user, TeamMemberStatus.ACTIVE)
                .stream()
                .filter(tm -> tm.getRole().equals(TeamMemberRole.LEADER))
                .collect(Collectors.toList());

        return leaderMemberships.stream()
                .map(leaderMembership -> {
                    Team team = leaderMembership.getTeam();
                    List<TeamMember> allMembers = teamMemberRepository.findAllByTeamAndStatus(team,
                            TeamMemberStatus.ACTIVE);

                    // Kiểm tra eligibility cho từng member (loại trừ team hiện tại)
                    List<TeamEligibilityOverviewDTO.MemberEligibilityDetailDTO> memberDetails = allMembers.stream()
                            .map(member -> {
                                var eligibility = eligibilityService.checkUserEligibilityExcludingCurrentTeam(
                                        member.getUser().getId(),
                                        tournamentId,
                                        team.getId() // ⭐ Loại trừ team hiện tại khi check
                                );

                                return TeamEligibilityOverviewDTO.MemberEligibilityDetailDTO.builder()
                                        .userId(member.getUser().getId())
                                        .name(member.getUser().getName())
                                        .avatar(member.getUser().getAvatarUrl())
                                        .role(member.getRole().name())
                                        .isEligible(eligibility != null ? eligibility.isEligible() : false)
                                        .ineligibleReason(
                                                eligibility != null ? eligibility.getDetailMessage() : "Unknown")
                                        .build();
                            })
                            .collect(Collectors.toList());

                    long eligibleCount = memberDetails.stream().filter(m -> m.getIsEligible()).count();
                    long ineligibleCount = memberDetails.size() - eligibleCount;
                    boolean hasEligibleLeader = memberDetails.stream()
                            .anyMatch(m -> "LEADER".equals(m.getRole()) && m.getIsEligible());
                    List<TournamentRegistration> teamHistory = tournamentRegistrationRepository
                            .findByTeamIdOrderByRegistrationDateDesc(team.getId());

                    Integer totalJoined = teamHistory.size();
                    String lastTournamentName = null;
                    LocalDateTime lastTournamentDate = null;
                    Double completionRate = null;

                    if (!teamHistory.isEmpty()) {
                        TournamentRegistration lastReg = teamHistory.get(0);
                        lastTournamentName = lastReg.getTournament().getTitle();
                        lastTournamentDate = lastReg.getRegistrationDate();

                        long confirmedCount = tournamentRegistrationRepository
                                .countConfirmedRegistrationsByTeamId(team.getId());
                        completionRate = (double) confirmedCount / totalJoined * 100;
                    }

                    List<TournamentRegistration> existingReg = tournamentRegistrationRepository
                            .findByTournamentIdAndTeamIdAndStatusIn(tournamentId, team.getId(),
                                    List.of(
                                            TournamentRegistration.RegistrationStatus.PENDING,
                                            TournamentRegistration.RegistrationStatus.CONFIRMED));

                    String registrationStatus = existingReg != null && !existingReg.isEmpty()
                            ? existingReg.get(0).getStatus().name()
                            : null;
                    LocalDateTime registrationDate = existingReg != null && !existingReg.isEmpty()
                            ? existingReg.get(0).getRegistrationDate()
                            : null;

                    Boolean alreadyRegisteredInSeries = null;
                    String registeredTournamentName = null;
                    String cannotRegisterReason = null;

                    boolean canRegister = eligibleCount >= 5 && hasEligibleLeader;

                    return TeamEligibilityOverviewDTO.builder()
                            .teamId(team.getId())
                            .teamName(team.getName())
                            .teamLogo(team.getLogoUrl())
                            .totalMembers(memberDetails.size())
                            .eligibleMembers((int) eligibleCount)
                            .ineligibleMembers((int) ineligibleCount)
                            .canRegister(canRegister)
                            .members(memberDetails)
                            // Tournament history fields
                            .totalTournamentsJoined(totalJoined)
                            .lastTournamentName(lastTournamentName)
                            .lastTournamentDate(lastTournamentDate)
                            .registrationCompletionRate(completionRate)
                            .alreadyRegisteredInSeries(alreadyRegisteredInSeries)
                            .registeredTournamentName(registeredTournamentName)
                            .registrationStatus(registrationStatus)
                            .registrationDate(registrationDate)
                            .cannotRegisterReason(cannotRegisterReason)
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Override
    public org.springframework.data.domain.Page<TeamEligibilityOverviewDTO> getMyTeamsEligibility(User user,
            Long tournamentId, org.springframework.data.domain.Pageable pageable) {
        // ⚡ OPTIMIZATION 1: Chỉ lấy teams của user là leader với pagination ngay từ DB
        List<TeamMember> allLeaderMemberships = teamMemberRepository
                .findAllByUserAndStatus(user, TeamMemberStatus.ACTIVE)
                .stream()
                .filter(tm -> tm.getRole().equals(TeamMemberRole.LEADER))
                .collect(Collectors.toList());

        int totalElements = allLeaderMemberships.size();

        // ⚡ OPTIMIZATION 2: Apply pagination trước khi xử lý
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), totalElements);

        if (start >= totalElements) {
            return new org.springframework.data.domain.PageImpl<>(
                    java.util.Collections.emptyList(),
                    pageable,
                    totalElements);
        }

        List<TeamMember> pagedLeaderMemberships = allLeaderMemberships.subList(start, end);

        // ⚡ OPTIMIZATION 3: Chỉ xử lý teams trong trang hiện tại
        List<TeamEligibilityOverviewDTO> pageTeams = pagedLeaderMemberships.stream()
                .map(leaderMembership -> {
                    Team team = leaderMembership.getTeam();
                    List<TeamMember> allMembers = teamMemberRepository.findAllByTeamAndStatus(team,
                            TeamMemberStatus.ACTIVE);

                    // ⚡ OPTIMIZATION 4: Tính eligibility count WITHOUT loading member details
                    long eligibleCount = allMembers.stream()
                            .filter(member -> {
                                var eligibility = eligibilityService.checkUserEligibilityExcludingCurrentTeam(
                                        member.getUser().getId(), tournamentId, team.getId());
                                return eligibility != null && eligibility.isEligible();
                            })
                            .count();

                    long ineligibleCount = allMembers.size() - eligibleCount;
                    boolean hasEligibleLeader = allMembers.stream()
                            .anyMatch(m -> m.getRole().equals(TeamMemberRole.LEADER) &&
                                    eligibilityService.checkUserEligibilityExcludingCurrentTeam(
                                            m.getUser().getId(), tournamentId, team.getId()).isEligible());

                    // ⚡ OPTIMIZATION 5: Lazy load tournament history
                    List<TournamentRegistration> teamHistory = tournamentRegistrationRepository
                            .findByTeamIdOrderByRegistrationDateDesc(team.getId());

                    Integer totalJoined = teamHistory.size();
                    String lastTournamentName = null;
                    LocalDateTime lastTournamentDate = null;
                    Double completionRate = null;

                    if (!teamHistory.isEmpty()) {
                        TournamentRegistration lastReg = teamHistory.get(0);
                        lastTournamentName = lastReg.getTournament().getTitle();
                        lastTournamentDate = lastReg.getRegistrationDate();
                        long confirmedCount = tournamentRegistrationRepository
                                .countConfirmedRegistrationsByTeamId(team.getId());
                        completionRate = totalJoined > 0 ? (double) confirmedCount / totalJoined * 100 : 0.0;
                    }

                    List<TournamentRegistration> existingReg = tournamentRegistrationRepository
                            .findByTournamentIdAndTeamIdAndStatusIn(tournamentId, team.getId(),
                                    List.of(TournamentRegistration.RegistrationStatus.PENDING,
                                            TournamentRegistration.RegistrationStatus.CONFIRMED));

                    String registrationStatus = existingReg != null && !existingReg.isEmpty()
                            ? existingReg.get(0).getStatus().name()
                            : null;
                    LocalDateTime registrationDate = existingReg != null && !existingReg.isEmpty()
                            ? existingReg.get(0).getRegistrationDate()
                            : null;

                    boolean canRegister = eligibleCount >= 5 && hasEligibleLeader;

                    // ⚡ OPTIMIZATION 6: KHÔNG load members detail - để frontend lazy load khi
                    // expand
                    // Giảm payload từ hàng trăm KB xuống chỉ vài KB

                    return TeamEligibilityOverviewDTO.builder()
                            .teamId(team.getId())
                            .teamName(team.getName())
                            .teamLogo(team.getLogoUrl())
                            .totalMembers(allMembers.size())
                            .eligibleMembers((int) eligibleCount)
                            .ineligibleMembers((int) ineligibleCount)
                            .canRegister(canRegister)
                            .members(null) // ⚡ NULL - Frontend sẽ lazy load khi cần
                            .totalTournamentsJoined(totalJoined)
                            .lastTournamentName(lastTournamentName)
                            .lastTournamentDate(lastTournamentDate)
                            .registrationCompletionRate(completionRate)
                            .alreadyRegisteredInSeries(null)
                            .registeredTournamentName(null)
                            .registrationStatus(registrationStatus)
                            .registrationDate(registrationDate)
                            .cannotRegisterReason(null)
                            .build();
                })
                .collect(Collectors.toList());

        return new org.springframework.data.domain.PageImpl<>(pageTeams, pageable, totalElements);
    }

    @Override
    @Transactional(readOnly = true)
    public TeamMemberEligibilityDTO getTeamMemberEligibility(Long teamId, Long tournamentId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found with id: " + teamId));

        // Validate tournament exists
        tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException(
                        "Tournament not found with id: " + tournamentId));

        List<TeamMember> activeMembers = teamMemberRepository.findAllByTeamAndStatus(
                team,
                TeamMemberStatus.ACTIVE);

        if (activeMembers.isEmpty()) {
            throw new IllegalStateException("Team has no active members");
        }

        List<TeamMemberEligibilityDTO.MemberStatus> memberStatuses = new ArrayList<>();

        for (TeamMember member : activeMembers) {
            User user = member.getUser();

            // Check eligibility excluding current team
            EligibleResponse eligibilityCheck = eligibilityService.checkUserEligibilityExcludingCurrentTeam(
                    user.getId(),
                    tournamentId,
                    teamId);

            // Build member status
            TeamMemberEligibilityDTO.MemberStatus memberStatus = TeamMemberEligibilityDTO.MemberStatus
                    .builder()
                    .userId(user.getId())
                    .userName(user.getName())
                    .userAvatar(user.getAvatarUrl())
                    .role(member.getRole().name())
                    .isEligible(eligibilityCheck.isEligible())
                    .ineligibleReason(eligibilityCheck.getDetailMessage())
                    .build();

            memberStatuses.add(memberStatus);
        }

        return TeamMemberEligibilityDTO.builder()
                .teamId(teamId)
                .teamName(team.getName())
                .members(memberStatuses)
                .build();
    }

    @Override
    public Long getPendingJoinRequestsCount(Long teamId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));
        return joinTeamRequestRepository.countPendingByTeamId(teamId);
    }

    @Override
    public TeamCurrentTournamentDTO getCurrentTournament(Long teamId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));

        // Find active tournament registration (CONFIRMED or PENDING status)
        List<TournamentRegistration.RegistrationStatus> activeStatuses = Arrays.asList(
                TournamentRegistration.RegistrationStatus.CONFIRMED,
                TournamentRegistration.RegistrationStatus.PENDING);

        List<TournamentRegistration> activeRegistrations = tournamentRegistrationRepository
                .findByTeamIdAndStatusIn(teamId, activeStatuses);

        if (activeRegistrations.isEmpty()) {
            return null; // No active tournament
        }

        // Filter out FINISHED and CANCELLED tournaments
        List<TournamentRegistration> relevantRegistrations = activeRegistrations.stream()
                .filter(reg -> {
                    com.g96.base.enums.TournamentStatus status = reg.getTournament().getStatus();
                    return status != com.g96.base.enums.TournamentStatus.FINISHED
                            && status != com.g96.base.enums.TournamentStatus.CANCELLED;
                })
                .collect(java.util.stream.Collectors.toList());

        if (relevantRegistrations.isEmpty()) {
            return null; // No active/relevant tournament
        }

        LocalDateTime now = LocalDateTime.now();

        // Sort by priority:
        // 1. PENDING with REGISTRATION_OPEN tournament (sorted by registrationCloseDate
        // ASC - soonest first)
        // 2. CONFIRMED with ONGOING tournament
        // 3. CONFIRMED with upcoming tournament (sorted by ongoingStartDate ASC -
        // soonest first)
        relevantRegistrations.sort((a, b) -> {
            TournamentRegistration.RegistrationStatus statusA = a.getStatus();
            TournamentRegistration.RegistrationStatus statusB = b.getStatus();
            com.g96.base.enums.TournamentStatus tournamentStatusA = a.getTournament().getStatus();
            com.g96.base.enums.TournamentStatus tournamentStatusB = b.getTournament().getStatus();

            // Priority 1: PENDING with REGISTRATION_OPEN (highest priority - needs action)
            boolean aPendingOpen = statusA == TournamentRegistration.RegistrationStatus.PENDING
                    && tournamentStatusA == com.g96.base.enums.TournamentStatus.REGISTRATION_OPEN;
            boolean bPendingOpen = statusB == TournamentRegistration.RegistrationStatus.PENDING
                    && tournamentStatusB == com.g96.base.enums.TournamentStatus.REGISTRATION_OPEN;

            if (aPendingOpen && !bPendingOpen)
                return -1;
            if (!aPendingOpen && bPendingOpen)
                return 1;
            if (aPendingOpen && bPendingOpen) {
                // Both PENDING + REGISTRATION_OPEN: sort by registrationCloseDate (soonest
                // first)
                LocalDateTime closeA = a.getTournament().getRegistrationCloseDate();
                LocalDateTime closeB = b.getTournament().getRegistrationCloseDate();
                if (closeA != null && closeB != null)
                    return closeA.compareTo(closeB);
                if (closeA != null)
                    return -1;
                if (closeB != null)
                    return 1;
                return 0;
            }

            // Priority 2: CONFIRMED with ONGOING
            boolean aConfirmedOngoing = statusA == TournamentRegistration.RegistrationStatus.CONFIRMED
                    && tournamentStatusA == com.g96.base.enums.TournamentStatus.ONGOING;
            boolean bConfirmedOngoing = statusB == TournamentRegistration.RegistrationStatus.CONFIRMED
                    && tournamentStatusB == com.g96.base.enums.TournamentStatus.ONGOING;

            if (aConfirmedOngoing && !bConfirmedOngoing)
                return -1;
            if (!aConfirmedOngoing && bConfirmedOngoing)
                return 1;

            // Priority 3: Sort by tournament start date (soonest first)
            java.time.LocalDate startA = a.getTournament().getOngoingStartDate();
            java.time.LocalDate startB = b.getTournament().getOngoingStartDate();
            if (startA != null && startB != null)
                return startA.compareTo(startB);
            if (startA != null)
                return -1;
            if (startB != null)
                return 1;

            return 0;
        });

        // Get the highest priority registration
        TournamentRegistration registration = relevantRegistrations.get(0);
        Tournament tournament = registration.getTournament();

        TeamCurrentTournamentDTO.TeamCurrentTournamentDTOBuilder builder = TeamCurrentTournamentDTO.builder()
                .tournamentId(tournament.getId())
                .tournamentTitle(tournament.getTitle())
                .tournamentBanner(tournament.getBannerUrl())
                .tournamentStartDate(tournament.getOngoingStartDate())
                .tournamentEndDate(tournament.getEndDate())
                .registrationCloseDate(tournament.getRegistrationCloseDate())
                .registrationStatus(registration.getStatus().toString())
                .tournamentStatus(tournament.getStatus().toString()) // Add tournament status
                .competitionLocation(tournament.getCompetitionLocation());

        // Build contextual notification message
        String notificationMessage = "";

        if (registration.getStatus() == TournamentRegistration.RegistrationStatus.PENDING) {
            // For PENDING status: Remind about registration deadline
            if (tournament.getRegistrationCloseDate() != null) {
                long daysUntilClose = java.time.temporal.ChronoUnit.DAYS.between(
                        now.toLocalDate(),
                        tournament.getRegistrationCloseDate().toLocalDate());

                if (daysUntilClose <= 0) {
                    notificationMessage = "⏰ Hạn đăng ký đã gần đến! Vui lòng hoàn thiện đơn đăng ký ngay.";
                } else if (daysUntilClose <= 3) {
                    notificationMessage = String.format(
                            "⏰ Còn %d ngày để hoàn thiện đơn đăng ký! Hãy chuẩn bị đầy đủ thông tin.", daysUntilClose);
                } else {
                    notificationMessage = String.format(
                            "📝 Đơn đang chờ xử lý. Hạn đăng ký: %s. Vui lòng hoàn thiện sớm!",
                            tournament.getRegistrationCloseDate().toLocalDate());
                }
            } else {
                notificationMessage = "📝 Đơn đăng ký đang chờ xử lý. Vui lòng hoàn thiện thông tin.";
            }
            builder.notificationMessage(notificationMessage);

        } else if (registration.getStatus() == TournamentRegistration.RegistrationStatus.CONFIRMED) {
            long daysUntilStart = java.time.temporal.ChronoUnit.DAYS.between(
                    now.toLocalDate(), tournament.getOngoingStartDate());

            if (daysUntilStart > 0 && daysUntilStart <= 7) {
                notificationMessage = String.format("🎮 Giải đấu sẽ bắt đầu sau %d ngày! Hãy chuẩn bị thật tốt.",
                        daysUntilStart);
            } else if (daysUntilStart == 0) {
                notificationMessage = "🔥 Giải đấu bắt đầu hôm nay!";
            } else if (daysUntilStart < 0) {
                notificationMessage = "⚔️ Giải đấu đang diễn ra";
            } else {
                notificationMessage = "✅ Đăng ký thành công! Hãy theo dõi thông tin trận đấu.";
            }
            builder.notificationMessage(notificationMessage)
                    .nextMatchId(null)
                    .nextOpponentName(null)
                    .nextMatchTime(null)
                    .nextMatchLocation(null);
        }

        return builder.build();
    }

    @Override
    public List<UpcomingMatchDTO> getUpcomingMatches(Long teamId, int limit) {
        Pageable pageable = PageRequest.of(0, limit);
        List<com.g96.base.model.Match> matches = matchRepository.findUpcomingMatchesByTeamId(teamId, pageable);
        return matches.stream().map(match -> {
            UpcomingMatchDTO dto = new UpcomingMatchDTO();
            dto.setMatchId(match.getId());

            // Access bracket directly from bracketRound
            var bracket = match.getBracketRound().getBracket();
            dto.setTournamentId(bracket.getTournament().getId());
            dto.setTournamentName(bracket.getTournament().getTitle());

            // Convert technical round name to display name
            String roundName = match.getBracketRound().getName();
            int roundNumber = match.getBracketRound().getRoundNumber();
            String displayRoundName = convertRoundName(roundName, roundNumber);

            dto.setRound(displayRoundName);
            dto.setRoundName(displayRoundName);
            dto.setMatchFormat(match.getFormat() != null ? match.getFormat().toString() : "BO3");

            // Team 1 (Team A)
            if (match.getTeamA() != null) {
                dto.setTeam1Id(match.getTeamA().getTeam().getId());
                dto.setTeam1Name(match.getTeamA().getTeam().getName());
                dto.setTeam1Logo(match.getTeamA().getTeam().getLogoUrl());
            }

            // Team 2 (Team B)
            if (match.getTeamB() != null) {
                dto.setTeam2Id(match.getTeamB().getTeam().getId());
                dto.setTeam2Name(match.getTeamB().getTeam().getName());
                dto.setTeam2Logo(match.getTeamB().getTeam().getLogoUrl());
            }

            // Set match time and location from MatchSchedule
            if (match.getMatchSchedules() != null && !match.getMatchSchedules().isEmpty()) {
                MatchSchedule schedule = match.getMatchSchedules().get(0);
                if (schedule.getMatchDate() != null && schedule.getStartTime() != null) {
                    LocalDateTime matchDateTime = LocalDateTime.of(schedule.getMatchDate(), schedule.getStartTime());
                    dto.setMatchTime(matchDateTime);
                    dto.setScheduledTime(matchDateTime); // Set both fields for compatibility
                }
                if (schedule.getVenue() != null) {
                    dto.setMatchLocation(schedule.getVenue().getName());
                }
            }

            // Determine opponent
            TournamentRegistration opponent = null;
            if (match.getTeamA() != null && match.getTeamA().getTeam().getId().equals(teamId)) {
                opponent = match.getTeamB();
            } else if (match.getTeamB() != null && match.getTeamB().getTeam().getId().equals(teamId)) {
                opponent = match.getTeamA();
            }

            if (opponent != null) {
                dto.setOpponentName(opponent.getTeam().getName());
                dto.setOpponentLogo(opponent.getTeam().getLogoUrl());
            } else {
                dto.setOpponentName("TBD");
            }

            // Populate roster for the team
            TournamentRegistration teamReg = tournamentRegistrationRepository.findByTournamentIdAndTeamId(
                    bracket.getTournament().getId(), teamId).orElse(null);

            if (teamReg != null && teamReg.getStatus() == TournamentRegistration.RegistrationStatus.CONFIRMED) {
                List<RosterMemberDTO> roster = teamReg.getRoster().stream()
                        .map(tr -> new RosterMemberDTO(
                                tr.getUser().getId(),
                                tr.getUser().getName(),
                                tr.getUser().getAvatarUrl(),
                                "Official" // Or map from tr.getRole() if available, but TournamentRoster might not have
                                           // role enum same as TeamMember
                ))
                        .collect(Collectors.toList());
                dto.setRoster(roster);
            }

            return dto;
        }).collect(Collectors.toList());
    }

    @Override
    public List<TeamHistoryDTO> getMyTeamHistory(User user) {
        List<TeamMember> allMemberships = teamMemberRepository.findAllByUser(user);
        return allMemberships.stream()
                .filter(tm -> {
                    boolean isLeftOrRemoved = tm.getStatus() == TeamMemberStatus.LEFT
                            || tm.getStatus() == TeamMemberStatus.REMOVED;
                    boolean isTeamDeletedOrInactive = tm.getTeam().getStatus() == TeamStatus.DELETED
                            || tm.getTeam().getStatus() == TeamStatus.INACTIVE;
                    return isLeftOrRemoved || isTeamDeletedOrInactive;
                })
                .map(tm -> {
                    TeamHistoryDTO dto = new TeamHistoryDTO();
                    dto.setTeamId(tm.getTeam().getId());
                    dto.setTeamName(tm.getTeam().getName());
                    dto.setTeamLogo(tm.getTeam().getLogoUrl());
                    dto.setJoinedAt(tm.getJoinedAt());
                    dto.setMemberStatus(tm.getStatus().getValue());
                    dto.setTeamStatus(tm.getTeam().getStatus().getValue());
                    dto.setRole(tm.getRole().getValue());
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<com.g96.base.dto.TeamRegistrationDTO> getTeamRegistrations(Long teamId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));

        List<TournamentRegistration> registrations = tournamentRegistrationRepository
                .findByTeamIdOrderByRegistrationDateDesc(teamId);

        return registrations.stream().map(reg -> {
            com.g96.base.dto.TeamRegistrationDTO dto = new com.g96.base.dto.TeamRegistrationDTO();
            dto.setId(reg.getId());
            dto.setTournamentId(reg.getTournament().getId());
            dto.setTournamentName(reg.getTournament().getTitle());
            dto.setTournamentBanner(reg.getTournament().getBannerUrl());
            dto.setStatus(reg.getStatus().toString());
            dto.setTournamentStatus(reg.getTournament().getStatus().toString()); // Add tournament status
            dto.setRegistrationDate(reg.getRegistrationDate());
            dto.setDeadline(reg.getTournament().getRegistrationCloseDate());
            dto.setStartDate(reg.getTournament().getOngoingStartDate());
            dto.setRosterCount(reg.getRoster() != null ? reg.getRoster().size() : 0);

            List<RosterMemberDTO> roster = new ArrayList<>();
            if (reg.getStatus() == TournamentRegistration.RegistrationStatus.CONFIRMED) {
                // Get from TournamentRoster
                if (reg.getRoster() != null) {
                    roster = reg.getRoster().stream()
                            .map(tr -> new RosterMemberDTO(
                                    tr.getUser().getId(),
                                    tr.getUser().getName(),
                                    tr.getUser().getAvatarUrl(),
                                    "Official"))
                            .collect(Collectors.toList());
                }
            } else {
                // Get from TournamentInvitation (Accepted & Active TeamMember)
                List<TournamentInvitation> acceptedInvites = tournamentInvitationRepository
                        .findByTeamIdAndTournamentIdAndStatus(
                                team.getId(), reg.getTournament().getId(),
                                TournamentInvitation.InvitationStatus.ACCEPTED);

                roster = acceptedInvites.stream()
                        .map(invite -> {
                            User u = invite.getUser();
                            if (u == null)
                                return null;

                            // Check if still active team member and get role
                            TeamMember tm = teamMemberRepository.findByTeamAndUser(team, u).orElse(null);

                            if (tm != null && tm.getStatus() == TeamMemberStatus.ACTIVE) {
                                return new RosterMemberDTO(
                                        u.getId(),
                                        u.getName(),
                                        u.getAvatarUrl(),
                                        tm.getRole().getValue());
                            }
                            return null;
                        })
                        .filter(java.util.Objects::nonNull)
                        .collect(Collectors.toList());
            }
            dto.setRoster(roster);
            dto.setRosterCount(roster.size()); // Update count based on actual fetched roster

            return dto;
        }).collect(Collectors.toList());
    }

    @Override
    public List<com.g96.base.dto.TeamTournamentHistoryDTO> getTeamTournamentHistory(Long teamId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));

        List<TournamentRegistration> registrations = tournamentRegistrationRepository
                .findByTeamIdOrderByRegistrationDateDesc(teamId);

        // Filter for finished tournaments where the team participated
        return registrations.stream()
                .filter(reg -> reg.getTournament().getStatus() == com.g96.base.enums.TournamentStatus.FINISHED
                        && reg.getStatus() == TournamentRegistration.RegistrationStatus.CONFIRMED)
                .map(reg -> {
                    Tournament tournament = reg.getTournament();

                    // Get all matches for this team in this tournament
                    List<com.g96.base.model.Match> teamMatches = matchRepository
                            .findByBracketRound_Bracket_Tournament_Id(tournament.getId())
                            .stream()
                            .filter(match -> (match.getTeamA() != null && match.getTeamA().getId().equals(reg.getId()))
                                    ||
                                    (match.getTeamB() != null && match.getTeamB().getId().equals(reg.getId())))
                            .filter(match -> match.getStatus() == com.g96.base.enums.MatchStatus.finished)
                            .collect(Collectors.toList());

                    // Calculate wins and losses
                    int wins = 0;
                    int losses = 0;
                    String achievement = "";

                    List<com.g96.base.dto.TeamTournamentHistoryDTO.MatchHistoryDTO> matchHistoryList = new ArrayList<>();

                    for (com.g96.base.model.Match match : teamMatches) {
                        boolean isTeamA = match.getTeamA() != null && match.getTeamA().getId().equals(reg.getId());
                        TournamentRegistration opponent = isTeamA ? match.getTeamB() : match.getTeamA();

                        String result;
                        if (match.getWinner() != null && match.getWinner().getId().equals(reg.getId())) {
                            wins++;
                            result = "WIN";
                        } else if (match.getWinner() != null) {
                            losses++;
                            result = "LOSS";
                        } else {
                            result = "DRAW";
                        }

                        // Extract match time from schedule if available
                        LocalDateTime matchTime = null;
                        if (match.getMatchSchedules() != null && !match.getMatchSchedules().isEmpty()) {
                            var schedule = match.getMatchSchedules().get(0);
                            if (schedule.getMatchDate() != null && schedule.getStartTime() != null) {
                                matchTime = LocalDateTime.of(schedule.getMatchDate(), schedule.getStartTime());
                            }
                        }

                        com.g96.base.dto.TeamTournamentHistoryDTO.MatchHistoryDTO matchHistory = com.g96.base.dto.TeamTournamentHistoryDTO.MatchHistoryDTO
                                .builder()
                                .matchId(match.getId())
                                .opponentName(opponent != null ? opponent.getTeamName() : "TBD")
                                .opponentLogo(opponent != null ? opponent.getTeamLogoUrl() : null)
                                .result(result)
                                .scoreTeam(isTeamA ? match.getScoreTeamA() : match.getScoreTeamB())
                                .scoreOpponent(isTeamA ? match.getScoreTeamB() : match.getScoreTeamA())
                                .roundName(convertRoundName(match.getBracketRound().getName(),
                                        match.getBracketRound().getRoundNumber()))
                                .matchTime(matchTime)
                                .build();

                        matchHistoryList.add(matchHistory);
                    }

                    // Determine achievement based on round reached
                    // NOTE: roundNumber is REVERSED: 1 = Final, 2 = Semi-final, etc.
                    // Lower roundNumber = further in tournament
                    if (!teamMatches.isEmpty()) {
                        // Get MINIMUM round number (closest to final)
                        int minRoundReached = teamMatches.stream()
                                .mapToInt(match -> match.getBracketRound().getRoundNumber())
                                .min()
                                .orElse(Integer.MAX_VALUE);

                        // Check if team won THE FINAL (roundNumber = 1)
                        boolean isChampion = teamMatches.stream()
                                .anyMatch(match -> match.getBracketRound().getRoundNumber() == 1 &&
                                        match.getWinner() != null &&
                                        match.getWinner().getId().equals(reg.getId()));

                        if (isChampion) {
                            achievement = "Vô địch";
                        } else {
                            // Check if they lost at their minimum round
                            boolean lostAtMinRound = teamMatches.stream()
                                    .filter(match -> match.getBracketRound().getRoundNumber() == minRoundReached)
                                    .anyMatch(match -> match.getWinner() != null &&
                                            !match.getWinner().getId().equals(reg.getId()));

                            if (lostAtMinRound) {
                                achievement = getRankByRound(minRoundReached, tournament.getNumberOfTeam());
                            }
                        }
                    }

                    return com.g96.base.dto.TeamTournamentHistoryDTO.builder()
                            .tournamentId(tournament.getId())
                            .tournamentName(tournament.getTitle())
                            .tournamentBanner(tournament.getBannerUrl())
                            .achievement(achievement)
                            .date(reg.getRegistrationDate())
                            .totalMatches(teamMatches.size())
                            .wins(wins)
                            .losses(losses)
                            .matches(matchHistoryList)
                            .build();
                }).collect(Collectors.toList());
    }

    @Override
    public com.g96.base.dto.TeamStatisticsDTO getTeamStatistics(Long teamId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));

        // Get all tournament registrations for this team
        List<TournamentRegistration> registrations = tournamentRegistrationRepository
                .findByTeamIdOrderByRegistrationDateDesc(teamId);

        // Filter only CONFIRMED registrations (team actually participated)
        List<TournamentRegistration> confirmedRegistrations = registrations.stream()
                .filter(reg -> reg.getStatus() == TournamentRegistration.RegistrationStatus.CONFIRMED)
                .collect(Collectors.toList());

        int totalTournaments = confirmedRegistrations.size();
        int totalWins = 0;
        int totalMatches = 0;
        String highestRank = "Chưa có";
        String highestRankTournament = null;
        int bestRoundNumber = 0;

        // Loop through each confirmed registration to calculate statistics
        for (TournamentRegistration registration : confirmedRegistrations) {
            Tournament tournament = registration.getTournament();

            // Get all matches for this team in this tournament
            List<com.g96.base.model.Match> teamMatches = matchRepository
                    .findByBracketRound_Bracket_Tournament_Id(tournament.getId())
                    .stream()
                    .filter(match -> (match.getTeamA() != null && match.getTeamA().getId().equals(registration.getId()))
                            ||
                            (match.getTeamB() != null && match.getTeamB().getId().equals(registration.getId())))
                    .filter(match -> match.getStatus() == com.g96.base.enums.MatchStatus.finished)
                    .collect(Collectors.toList());

            // Count wins and matches
            for (com.g96.base.model.Match match : teamMatches) {
                totalMatches++;
                if (match.getWinner() != null && match.getWinner().getId().equals(registration.getId())) {
                    totalWins++;
                }
            }

            // Determine highest round reached
            // NOTE: roundNumber is REVERSED: 1 = Final, 2 = Semi-final, 3 = Quarter-final,
            // etc.
            // So LOWER roundNumber means they reached FURTHER in the tournament
            if (!teamMatches.isEmpty()) {
                // Get the MINIMUM round number (closest to final)
                int minRoundReached = teamMatches.stream()
                        .mapToInt(match -> match.getBracketRound().getRoundNumber())
                        .min()
                        .orElse(Integer.MAX_VALUE);

                // Check if this team won THE FINAL (roundNumber = 1)
                boolean isChampion = teamMatches.stream()
                        .anyMatch(match -> match.getBracketRound().getRoundNumber() == 1 &&
                                match.getWinner() != null &&
                                match.getWinner().getId().equals(registration.getId()));

                // Determine rank based on round reached
                String currentRank;
                if (isChampion) {
                    currentRank = "Vô địch";
                } else {
                    // Check if they LOST at this round or just haven't played next round yet
                    boolean lostAtMinRound = teamMatches.stream()
                            .filter(match -> match.getBracketRound().getRoundNumber() == minRoundReached)
                            .anyMatch(match -> match.getWinner() != null &&
                                    !match.getWinner().getId().equals(registration.getId()));

                    if (lostAtMinRound) {
                        // They lost at this round, rank based on their elimination round
                        currentRank = getRankByRound(minRoundReached, tournament.getNumberOfTeam());
                    } else {
                        // Tournament still ongoing or they won their last match
                        // Don't count as achievement yet
                        currentRank = "";
                    }
                }

                // Update highest rank if this is better
                int currentRankValue = getRankValue(currentRank);
                int highestRankValue = getRankValue(highestRank);

                if (currentRankValue > highestRankValue) {
                    highestRank = currentRank;
                    highestRankTournament = tournament.getTitle();
                    bestRoundNumber = minRoundReached;
                }
            }
        }

        // Calculate win rate
        Double winRate = totalMatches > 0 ? (totalWins * 100.0 / totalMatches) : 0.0;

        return com.g96.base.dto.TeamStatisticsDTO.builder()
                .winRate(winRate)
                .totalWins(totalWins)
                .totalMatches(totalMatches)
                .highestRank(highestRank)
                .highestRankTournament(highestRankTournament)
                .totalTournaments(totalTournaments)
                .build();
    }

    private String getRankByRound(int roundNumber, int tournamentSize) {
        int teamsAtRound = (int) Math.pow(2, roundNumber);

        if (teamsAtRound <= 2) {
            return "Á quân"; // Runner-up (lost in final)
        } else if (teamsAtRound >= 4) {
            return "Top " + teamsAtRound;
        }
        return "";
    }

    private String convertRoundName(String technicalName, int roundNumber) {
        // If already a nice name (not "Round X" format), return as is
        if (technicalName != null && !technicalName.matches("(?i)round\\s*\\d+")) {
            return technicalName;
        }

        // Map based on round number (counts down from early rounds to finals)
        switch (roundNumber) {
            case 1:
                return "Chung kết";
            case 2:
                return "Bán kết";
            case 3:
                return "Tứ kết";
            case 4:
                return "Vòng 16 đội";
            case 5:
                return "Vòng 32 đội";
            case 6:
                return "Vòng 64 đội";
            case 7:
                return "Vòng 128 đội";
            default:
                if (roundNumber > 7) {
                    return "Vòng " + (int) Math.pow(2, roundNumber) + " đội";
                }
                return "Vòng " + roundNumber;
        }
    }

    private int getRankValue(String rank) {
        switch (rank) {
            case "Vô địch":
                return 100;
            case "Á quân":
                return 90;
            case "Top 4":
                return 70;
            case "Top 8":
                return 50;
            case "Top 16":
                return 30;
            case "":
                return 10;
            default:
                return 0;
        }
    }

}
