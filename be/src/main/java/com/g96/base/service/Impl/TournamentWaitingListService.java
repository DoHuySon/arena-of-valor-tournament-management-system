package com.g96.base.service.Impl;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.RecruitingTeamDTO;
import com.g96.base.dto.TeamCaptainDTO;
import com.g96.base.dto.TournamentInviteDTO;
import com.g96.base.dto.TournamentWaitingListDTO;
import com.g96.base.dto.UpdateWaitingProfileRequest;
import com.g96.base.dto.WaitingListDTO;
import com.g96.base.dto.WaitingListFilterDTO;
import com.g96.base.enums.EnumHelper;
import com.g96.base.enums.InviteStatus;
import com.g96.base.enums.Position;
import com.g96.base.enums.RequestStatus;
import com.g96.base.enums.TeamMemberRole;
import com.g96.base.enums.TeamMemberStatus;
import com.g96.base.exception.ForbiddenException;
import com.g96.base.exception.NotFoundException;
import com.g96.base.mapper.TournamentWaitingListMapper;
import com.g96.base.model.JoinTeamRequest;
import com.g96.base.model.Team;
import com.g96.base.model.TeamInvite;
import com.g96.base.model.TeamMember;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegistration.RegistrationStatus;
import com.g96.base.model.TournamentWaitingList;
import com.g96.base.model.User;
import com.g96.base.repository.JoinTeamRequestRepository;
import com.g96.base.repository.TeamInviteRepository;
import com.g96.base.repository.TeamMemberRepository;
import com.g96.base.repository.TeamRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.repository.TournamentWaitingListRepository;
import com.g96.base.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TournamentWaitingListService {

    private final TournamentWaitingListRepository tournamentWaitingListRepository;
    private final TournamentRepository tournamentRepository;
    private final TournamentRegistrationRepository tournamentRegistrationRepository;
    private final TournamentRosterRepository tournamentRosterRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final JoinTeamRequestRepository joinTeamRequestRepository;
    private final TeamInviteRepository teamInviteRepository;
    private final UserRepository userRepository;
    private final TeamRepository teamRepository;
    private final com.g96.base.repository.TournamentTeamRecruitingRepository tournamentTeamRecruitingRepository;
    private final TournamentWaitingListMapper tournamentWaitingListMapper;

    public void toggleStatus(Long userId, Long tournamentId) {
        Optional<TournamentWaitingList> optionalEntry = tournamentWaitingListRepository
                .findByUserIdAndTournamentId(userId, tournamentId);
        if (optionalEntry.isPresent()) {
            TournamentWaitingList entry = optionalEntry.get();
            entry.setIsSeeking(!entry.getIsSeeking());
            tournamentWaitingListRepository.save(entry);
        } else {
            throw new NotFoundException("Record not found in waiting list");
        }
    }

    public TournamentWaitingListDTO getInfo(Long userId, Long tournamentId) {
        try {
            return tournamentWaitingListRepository.findByUserIdAndTournamentId(userId, tournamentId)
                    .map(tournamentWaitingListMapper::toDTO)
                    .orElseThrow(() -> new NotFoundException(
                            "Entry not found for userId: " + userId + " and tournamentId: " + tournamentId));
        } catch (NotFoundException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException(
                    "Error occurred while fetching info for userId: " + userId + " and tournamentId: " + tournamentId,
                    e);
        }
    }

    public void updateProfile(Long userId, Long tournamentId, UpdateWaitingProfileRequest request) {
        try {
            Position mainPosition = new EnumHelper<>(Position.class).fromString(request.getMainPosition());
            if (mainPosition == null)
                throw new NotFoundException("Position not found");

            Position subPosition = new EnumHelper<>(Position.class).fromString(request.getSubPosition());
            if (subPosition == null)
                subPosition = Position.ALL;

            var existingEntry = tournamentWaitingListRepository.findByUserIdAndTournamentId(userId, tournamentId);
            if (existingEntry.isPresent()) {
                var entry = existingEntry.get();
                entry.setMainPosition(mainPosition);
                entry.setSubPosition(subPosition);
                entry.setDescription(request.getDescription());
                tournamentWaitingListRepository.save(entry);
            } else {
                throw new NotFoundException("Record not found in waiting list");
            }
        } catch (NotFoundException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException("Failed to update profile", e);
        }
    }

    public Page<WaitingListDTO> getWaitingListByTournament(Long tournamentId, WaitingListFilterDTO filter,
            Pageable pageable) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found"));
        Page<TournamentWaitingList> waitingListPage = tournamentWaitingListRepository
                .findByFilterAndTournament(tournament, filter.getSearchTerm(), filter.getPositions(), pageable);
        return waitingListPage.map(this::convertToDTO);
    }

    private WaitingListDTO convertToDTO(TournamentWaitingList waitingList) {
        User user = waitingList.getUser();
        WaitingListDTO dto = new WaitingListDTO();
        dto.setId(waitingList.getId());
        dto.setUserId(user.getId());
        dto.setUserName(user.getName());
        dto.setUserAvatar(user.getAvatarUrl());
        dto.setMainPosition(waitingList.getMainPosition().name());
        dto.setSubPosition(waitingList.getSubPosition() != null ? waitingList.getSubPosition().name() : null);
        dto.setDescription(waitingList.getDescription());
        dto.setCreatedDate(waitingList.getCreatedDate());
        return dto;
    }

    public List<RecruitingTeamDTO> getRecruitingTeams(Long userId, Long tournamentId) {
        // Lấy tournament và user
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found"));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));

        // Lấy tất cả các team đang tuyển thành viên từ bảng tournament_team_recruiting
        List<com.g96.base.model.TournamentTeamRecruiting> recruitingRecords = tournamentTeamRecruitingRepository
                .findByTournamentAndIsRecruiting(tournament, true);

        // Chuyển đổi sang DTO và filter out teams mà user bị BLOCKED
        return recruitingRecords.stream()
                .filter(recruiting -> {
                    // Kiểm tra xem user có bị BLOCKED bởi team này không
                    Team team = recruiting.getTeam();
                    boolean isBlocked = joinTeamRequestRepository.existsBlockedRequest(team, user, tournament);
                    return !isBlocked; // Chỉ hiển thị các team mà user không bị block
                })
                .map(recruiting -> convertToRecruitingTeamDTO(recruiting, user, tournament))
                .collect(Collectors.toList());
    }

    private RecruitingTeamDTO convertToRecruitingTeamDTO(com.g96.base.model.TournamentTeamRecruiting recruiting,
            User user,
            Tournament tournament) {
        // Lấy team từ recruiting record
        Team team = recruiting.getTeam();
        List<TeamMember> teamMembers = teamMemberRepository.findAllByTeamAndStatus(team, TeamMemberStatus.ACTIVE);

        // Tìm captain (LEADER)
        TeamMember captain = teamMembers.stream()
                .filter(m -> m.getRole() == TeamMemberRole.LEADER)
                .findFirst()
                .orElse(null);

        TeamCaptainDTO captainDTO = null;
        if (captain != null) {
            User captainUser = captain.getUser();
            captainDTO = TeamCaptainDTO.builder()
                    .id(captainUser.getId())
                    .name(captainUser.getName())
                    .avatar(captainUser.getAvatarUrl())
                    .isCaptain(true)
                    .build();
        }

        // Kiểm tra xem user có đang là ACTIVE member của team này không
        boolean isActiveMember = teamMemberRepository
                .findByTeamAndUserAndStatus(team, user, TeamMemberStatus.ACTIVE)
                .isPresent();

        // Kiểm tra xem user đã gửi request cho team này chưa
        Optional<JoinTeamRequest> existingRequest = joinTeamRequestRepository
                .findByTeamAndRequestedByAndTournament(team, user, tournament);

        // Logic hasRequestSent:
        // - Nếu user đang là ACTIVE member → không hiển thị nút gửi request
        // - Nếu request status = PENDING → hiển thị "Đã gửi"
        // - Các trường hợp khác → cho phép gửi request
        Boolean hasRequestSent = isActiveMember || existingRequest
                .map(r -> r.getStatus() == RequestStatus.PENDING)
                .orElse(false);

        String requestStatus = existingRequest.map(r -> r.getStatus().name()).orElse(null);

        // Nếu user đang là member, set special status
        if (isActiveMember) {
            requestStatus = "ALREADY_MEMBER";
        }

        return RecruitingTeamDTO.builder()
                .id(team.getId())
                .name(team.getName())
                .logoUrl(team.getLogoUrl())
                .members(teamMembers.size())
                .totalSlots(team.getMaxMember() != null ? team.getMaxMember() : 5)
                .description(recruiting.getDescription() != null ? recruiting.getDescription() : team.getDescription())
                .positionsNeeded(recruiting.getPositionsNeeded())
                .captain(captainDTO)
                .hasRequestSent(hasRequestSent)
                .requestStatus(requestStatus)
                .build();
    }

    // Gửi yêu cầu tham gia đội (Best Practice: 1 request duy nhất cho mỗi team)
    public void sendJoinRequest(Long userId, Long teamId, Long tournamentId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found"));

        // QUAN TRỌNG: Kiểm tra xem user có đang là ACTIVE member của team này không
        Optional<TeamMember> activeMembership = teamMemberRepository
                .findByTeamAndUserAndStatus(team, user, TeamMemberStatus.ACTIVE);

        if (activeMembership.isPresent()) {
            throw new RuntimeException("You are already a member of this team");
        }

        // Kiểm tra xem đã có request chưa (1 user chỉ có 1 request cho 1 team trong
        // tournament)
        Optional<JoinTeamRequest> existingRequest = joinTeamRequestRepository
                .findByTeamAndRequestedByAndTournament(team, user, tournament);

        if (existingRequest.isPresent()) {
            JoinTeamRequest request = existingRequest.get();

            // Kiểm tra status hiện tại
            if (request.getStatus() == RequestStatus.PENDING) {
                throw new RuntimeException("You already have a pending request to this team");
            } else if (request.getStatus() == RequestStatus.BLOCKED) {
                throw new RuntimeException("You are blocked from joining this team");
            }

            // Các status khác (ACCEPTED, DECLINED, EXPIRED, CANCELLED) → Update và gửi lại
            // Trường hợp ACCEPTED: User đã được chấp nhận và đã rời team (LEFT), giờ muốn
            // vào lại
            request.setStatus(RequestStatus.PENDING);
            request.setUpdatedAt(java.time.LocalDateTime.now()); // Track lần gửi lại
            request.setExpiredAt(java.time.LocalDateTime.now().plusDays(7)); // Reset thời gian hết hạn
            joinTeamRequestRepository.save(request);
        } else {
            // Tạo request mới lần đầu
            JoinTeamRequest newRequest = new JoinTeamRequest();
            newRequest.setTeam(team);
            newRequest.setRequestedBy(user);
            newRequest.setTournament(tournament);
            newRequest.setStatus(RequestStatus.PENDING);
            newRequest.setCreatedAt(java.time.LocalDateTime.now());
            newRequest.setUpdatedAt(java.time.LocalDateTime.now());
            newRequest.setExpiredAt(java.time.LocalDateTime.now().plusDays(7));
            joinTeamRequestRepository.save(newRequest);
        }
    }

    // Lấy danh sách requests của user
    public List<com.g96.base.dto.JoinTeamRequestDTO> getUserJoinRequests(Long userId, Long tournamentId,
            List<RequestStatus> statuses) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found"));

        List<JoinTeamRequest> requests;
        if (statuses != null && !statuses.isEmpty()) {
            requests = joinTeamRequestRepository
                    .findByRequestedByAndTournamentAndStatusInOrderByCreatedAtDesc(user, tournament, statuses);
        } else {
            requests = joinTeamRequestRepository
                    .findByRequestedByAndTournamentOrderByCreatedAtDesc(user, tournament);
        }

        return requests.stream()
                .map(this::convertToJoinTeamRequestDTO)
                .collect(Collectors.toList());
    }

    // Lấy tất cả requests của user (không phân biệt tournament)
    public List<com.g96.base.dto.JoinTeamRequestDTO> getAllUserJoinRequests(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));

        List<JoinTeamRequest> requests = joinTeamRequestRepository
                .findByRequestedByOrderByCreatedAtDesc(user);

        return requests.stream()
                .map(this::convertToJoinTeamRequestDTO)
                .collect(Collectors.toList());
    }

    // Hủy join request (Best Practice: Update status thay vì xóa để giữ lịch sử)
    public void cancelJoinRequest(Long requestId, Long userId) {
        JoinTeamRequest request = joinTeamRequestRepository.findById(requestId)
                .orElseThrow(() -> new NotFoundException("Request not found"));

        // Kiểm tra xem request có thuộc về user không
        Long requestUserId = request.getRequestedBy().getId();
        if (!requestUserId.equals(userId)) {
            throw new RuntimeException("You don't have permission to cancel this request");
        }

        // Chỉ cho phép hủy request đang PENDING
        if (request.getStatus() != RequestStatus.PENDING) {
            throw new RuntimeException("Only pending requests can be cancelled");
        }

        // Set status thành CANCELLED để lưu lịch sử (không xóa)
        request.setStatus(RequestStatus.CANCELLED);
        request.setUpdatedAt(java.time.LocalDateTime.now());
        joinTeamRequestRepository.save(request);
    }

    private com.g96.base.dto.JoinTeamRequestDTO convertToJoinTeamRequestDTO(JoinTeamRequest request) {
        Team team = request.getTeam();
        return com.g96.base.dto.JoinTeamRequestDTO.builder()
                .id(request.getId())
                .teamId(team.getId())
                .teamName(team.getName())
                .teamLogoUrl(team.getLogoUrl())
                .userId(request.getRequestedBy().getId())
                .tournamentId(request.getTournament().getId())
                .status(request.getStatus())
                .createdAt(request.getCreatedAt())
                .updatedAt(request.getUpdatedAt())
                .expiredAt(request.getExpiredAt())
                .build();
    }

    // === Tournament Invite Methods ===

    /**
     * Lấy danh sách lời mời cho user trong một tournament cụ thể
     */
    public List<TournamentInviteDTO> getTournamentInvites(String userEmail, Long tournamentId,
            List<InviteStatus> statuses) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found"));

        List<TeamInvite> invites;
        if (statuses != null && !statuses.isEmpty()) {
            invites = teamInviteRepository.findByEmailAndTournamentIdAndStatusInOrderByCreatedAtDesc(
                    userEmail, tournamentId, statuses);
        } else {
            invites = teamInviteRepository.findByEmailAndTournamentIdOrderByCreatedAtDesc(
                    userEmail, tournamentId);
        }

        return invites.stream()
                .map(this::convertToTournamentInviteDTO)
                .collect(Collectors.toList());
    }

    /**
     * Chấp nhận lời mời tournament
     */
    @Transactional
    public void acceptTournamentInvite(Long inviteId, String userEmail) {
        TeamInvite invite = teamInviteRepository.findById(inviteId)
                .orElseThrow(() -> new NotFoundException("Invite not found"));

        if (!invite.getEmail().equals(userEmail)) {
            throw new RuntimeException("This invite is not for you");
        }

        if (invite.getStatus() != InviteStatus.PENDING) {
            throw new RuntimeException("This invite is not pending");
        }

        if (invite.getTournament() == null) {
            throw new RuntimeException("This is not a tournament invite");
        }

        // Tìm user theo email
        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            throw new NotFoundException("User not found with email: " + userEmail);
        }

        Team team = invite.getTeam();

        List<TeamMember> currentMembers = teamMemberRepository.findAllByTeamAndStatus(team,
                TeamMemberStatus.ACTIVE);
        long officialCount = currentMembers.stream().filter(m -> m.getRole() == TeamMemberRole.OFFICIAL)
                .count();
        long reserveCount = currentMembers.stream().filter(m -> m.getRole() == TeamMemberRole.RESERVE).count();

        TeamMemberRole role;
        if (officialCount < 4) {
            role = TeamMemberRole.OFFICIAL;
        } else if (reserveCount < 2) {
            role = TeamMemberRole.RESERVE;
        } else {
            throw new ForbiddenException("Team is full (4 Official + 2 Reserve)");
        }

        Optional<TeamMember> existingMemberOptional = teamMemberRepository.findByTeamAndUser(
                team, user);
        if (existingMemberOptional.isPresent()) {
            TeamMember existingMember = existingMemberOptional.get();
            existingMember.setStatus(TeamMemberStatus.ACTIVE);
            existingMember.setRole(role);
            existingMember.setJoinedAt(java.time.LocalDateTime.now()); // Cập nhật thời gian tham gia nếu cần
            teamMemberRepository.save(existingMember);
        } else {
            TeamMember newMember = new TeamMember();
            newMember.setTeam(team);
            newMember.setUser(user);
            newMember.setRole(role);
            newMember.setStatus(TeamMemberStatus.ACTIVE);
            newMember.setJoinedAt(java.time.LocalDateTime.now());
            teamMemberRepository.save(newMember);
        }
        // Cập nhật invite status
        invite.setStatus(InviteStatus.ACCEPTED);
        invite.setRespondedAt(java.time.LocalDateTime.now());
        teamInviteRepository.save(invite);
    }

    /**
     * Force accept: Rời team cũ PENDING/RECRUITING và join team mới
     * Chỉ dùng khi user xác nhận muốn rời team PENDING/RECRUITING
     */
    @Transactional
    public void forceAcceptTournamentInvite(Long inviteId, String userEmail) {
        TeamInvite invite = teamInviteRepository.findById(inviteId)
                .orElseThrow(() -> new NotFoundException("Invite not found"));

        if (!invite.getEmail().equals(userEmail)) {
            throw new RuntimeException("This invite is not for you");
        }

        if (invite.getStatus() != InviteStatus.PENDING) {
            throw new RuntimeException("This invite is not pending");
        }

        if (invite.getTournament() == null) {
            throw new RuntimeException("This is not a tournament invite");
        }

        // Tìm user theo email
        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            throw new NotFoundException("User not found with email: " + userEmail);
        }

        Team newTeam = invite.getTeam();

        // Rời các team PENDING/RECRUITING trong tournament này
        List<TournamentRegistration> pendingOrRecruitingTeams = tournamentRegistrationRepository
                .findByTournamentAndStatusIn(
                        invite.getTournament(),
                        List.of(RegistrationStatus.PENDING, RegistrationStatus.RECRUITING));

        for (TournamentRegistration registration : pendingOrRecruitingTeams) {
            Team team = registration.getTeam();
            Optional<TeamMember> existingMember = teamMemberRepository.findByTeamAndUserAndStatus(
                    team, user, TeamMemberStatus.ACTIVE);

            if (existingMember.isPresent()) {
                // Set status thành LEFT
                TeamMember member = existingMember.get();
                member.setStatus(TeamMemberStatus.LEFT);
                teamMemberRepository.save(member);
            }
        }

        // Thêm user vào team mới
        TeamMember newMember = new TeamMember();
        newMember.setTeam(newTeam);
        newMember.setUser(user);
        newMember.setRole(TeamMemberRole.OFFICIAL);
        newMember.setStatus(TeamMemberStatus.ACTIVE);
        newMember.setPosition(null); // Để null, captain sẽ assign position sau
        newMember.setJoinedAt(java.time.LocalDateTime.now());
        teamMemberRepository.save(newMember);

        // Cập nhật invite status
        invite.setStatus(InviteStatus.ACCEPTED);
        invite.setRespondedAt(java.time.LocalDateTime.now());
        teamInviteRepository.save(invite);
    }

    /**
     * Từ chối lời mời tournament
     */
    public void declineTournamentInvite(Long inviteId, String userEmail) {
        TeamInvite invite = teamInviteRepository.findById(inviteId)
                .orElseThrow(() -> new NotFoundException("Invite not found"));

        if (!invite.getEmail().equals(userEmail)) {
            throw new RuntimeException("This invite is not for you");
        }

        if (invite.getStatus() != InviteStatus.PENDING) {
            throw new RuntimeException("This invite is not pending");
        }

        invite.setStatus(InviteStatus.DECLINED);
        invite.setRespondedAt(java.time.LocalDateTime.now());
        teamInviteRepository.save(invite);
    }

    private TournamentInviteDTO convertToTournamentInviteDTO(TeamInvite invite) {
        Team team = invite.getTeam();
        User invitedByUser = invite.getInvitedBy();

        TeamCaptainDTO invitedByDTO = TeamCaptainDTO.builder()
                .id(invitedByUser.getId())
                .name(invitedByUser.getName())
                .avatar(invitedByUser.getAvatarUrl())
                .isCaptain(false) // Could check if they're captain
                .build();

        return TournamentInviteDTO.builder()
                .id(invite.getId())
                .teamId(team.getId())
                .teamName(team.getName())
                .teamLogoUrl(team.getLogoUrl())
                .tournamentId(invite.getTournament() != null ? invite.getTournament().getId() : null)
                .tournamentName(invite.getTournament() != null ? invite.getTournament().getTitle() : null)
                .status(invite.getStatus())
                .message(null) // TeamInvite doesn't have message field, could add if needed
                .createdAt(invite.getCreatedAt())
                .expiredAt(invite.getExpiredAt())
                .respondedAt(invite.getRespondedAt())
                .invitedBy(invitedByDTO)
                .build();
    }

    public boolean isUserInWaitingList(Long userId, Long tournamentId) {
        try {
            var entry = tournamentWaitingListRepository.findByUserIdAndTournamentId(userId, tournamentId);
            return entry.isPresent();
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException(e.getMessage());
        }
    }

    public void leaveWaitingList(Long userId, Long tournamentId) {
        try {
            var entry = tournamentWaitingListRepository.findByUserIdAndTournamentId(userId, tournamentId);
            if (entry.isPresent()) {
                // Xóa tất cả các JoinTeamRequest của user trong tournament này
                User user = userRepository.findById(userId)
                        .orElseThrow(() -> new NotFoundException("User not found"));
                Tournament tournament = tournamentRepository.findById(tournamentId)
                        .orElseThrow(() -> new NotFoundException("Tournament not found"));
                List<JoinTeamRequest> requests = joinTeamRequestRepository
                        .findByRequestedByAndTournamentOrderByCreatedAtDesc(user, tournament);
                joinTeamRequestRepository.deleteAll(requests);

                // Xóa entry khỏi waiting list
                tournamentWaitingListRepository.delete(entry.get());
            }
            // else {
            // throw new NotFoundException("Record not found in waiting list");
            // }
        } catch (NotFoundException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException("Failed to leave waiting list", e);
        }
    }
}
