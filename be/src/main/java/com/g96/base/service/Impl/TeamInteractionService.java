package com.g96.base.service.Impl;

import com.g96.base.dto.InteractionHistoryDTO;
import com.g96.base.dto.JoinRequestDTO;
import com.g96.base.enums.InviteStatus;
import com.g96.base.enums.TeamMemberRole;
import com.g96.base.enums.TeamMemberStatus;
import com.g96.base.exception.ForbiddenException;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.*;
import com.g96.base.enums.RequestStatus;
import com.g96.base.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class TeamInteractionService {

    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final TeamInviteRepository inviteRepository;
    private final JoinTeamRequestRepository requestRepository;
    private final UserRepository userRepository;

    // --- Logic cho "Yêu cầu tham gia" ---
    public List<JoinRequestDTO> getPendingRequests(Long teamId, User currentUser) {
        Team team = findTeamAndVerifyLeader(teamId, currentUser);
        List<JoinTeamRequest> requests = requestRepository.findByTeamAndStatusInOrderByCreatedAtDesc(team,
                List.of(RequestStatus.PENDING));
        return requests.stream().map(this::toJoinRequestDTO).collect(Collectors.toList());
    }

    public void respondToRequest(Long requestId, String action, User currentUser) {
        JoinTeamRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new NotFoundException("Request not found"));

        // Xác thực người thực hiện hành động là leader của team nhận yêu cầu
        findTeamAndVerifyLeader(request.getTeam().getId(), currentUser);

        // Chỉ có thể xử lý yêu cầu đang ở trạng thái PENDING (trừ UNBLOCK)
        if (!"UNBLOCK".equalsIgnoreCase(action) && request.getStatus() != RequestStatus.PENDING) {
            throw new ForbiddenException("Yêu cầu này không còn ở trạng thái chờ xử lý");
        }

        // UNBLOCK chỉ áp dụng cho request đang ở trạng thái BLOCKED
        if ("UNBLOCK".equalsIgnoreCase(action) && request.getStatus() != RequestStatus.BLOCKED) {
            throw new ForbiddenException("Chỉ có thể bỏ chặn yêu cầu đang bị chặn");
        }

        switch (action.toUpperCase()) {
            case "ACCEPT":
                // Logic thêm user vào team_members
                Team team = request.getTeam();
                User user = request.getRequestedBy();

                // Check if already a member (ACTIVE)
                if (teamMemberRepository.existsByTeamAndUserAndStatus(team, user, TeamMemberStatus.ACTIVE)) {
                    throw new IllegalStateException("User is already a member of this team");
                }

                // Determine Role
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

                // Check if member exists (any status) to reactivate or create new
                Optional<TeamMember> existingMemberOpt = teamMemberRepository.findByTeamAndUser(team, user);

                TeamMember memberToSave;
                if (existingMemberOpt.isPresent()) {
                    memberToSave = existingMemberOpt.get();
                    memberToSave.setStatus(TeamMemberStatus.ACTIVE);
                    memberToSave.setRole(role);
                    memberToSave.setJoinedAt(LocalDateTime.now()); // Update join time if needed
                } else {
                    memberToSave = new TeamMember();
                    memberToSave.setTeam(team);
                    memberToSave.setUser(user);
                    memberToSave.setRole(role);
                    memberToSave.setJoinedAt(LocalDateTime.now());
                    memberToSave.setStatus(TeamMemberStatus.ACTIVE);
                }
                teamMemberRepository.save(memberToSave);

                request.setStatus(RequestStatus.ACCEPTED);
                break;
            case "REJECT":
                request.setStatus(RequestStatus.DECLINED);
                break;
            case "BLOCK":
                request.setStatus(RequestStatus.BLOCKED);
                break;
            case "UNBLOCK":
                request.setStatus(RequestStatus.DECLINED);
                break;
            default:
                throw new IllegalArgumentException("Invalid action: " + action);
        }
        requestRepository.save(request);
    }

    // --- Logic cho "Lời mời đã gửi" & "Lịch sử" ---

    public List<InteractionHistoryDTO> getInteractionHistory(Long teamId, Long tournamentId, User currentUser) {
        Team team = findTeamAndVerifyLeader(teamId, currentUser);

        // 1. Lấy các lời mời đã gửi và đã kết thúc
        List<TeamInvite> finishedInvites = inviteRepository.findAllByTeamAndTournamentIdAndStatusIn(
                team,
                tournamentId,
                List.of(InviteStatus.DECLINED, InviteStatus.CANCELLED, InviteStatus.EXPIRED));

        // 2. Lấy các yêu cầu tham gia đã bị từ chối, chấp nhận HOẶC chặn
        List<JoinTeamRequest> requests = requestRepository.findByTeamAndStatusInOrderByCreatedAtDesc(team,
                List.of(RequestStatus.DECLINED, RequestStatus.ACCEPTED, RequestStatus.BLOCKED));

        // 3. Chuyển đổi và gộp 2 danh sách
        List<InteractionHistoryDTO> history = new ArrayList<>();

        finishedInvites.forEach(invite -> {
            InteractionHistoryDTO dto = new InteractionHistoryDTO();
            dto.setInteractionType("SENT_INVITE");

            // Lấy thông tin user từ email trong lời mời
            User invitedUserOpt = userRepository.findByEmail(invite.getEmail());
            if (invitedUserOpt != null) {
                dto.setPlayerId(invitedUserOpt.getId());
                dto.setPlayerName(invitedUserOpt.getName());
                dto.setPlayerAvatar(invitedUserOpt.getAvatarUrl());
            }
            // Nếu không tìm thấy user, các trường trên sẽ là null, có thể xử lý ở frontend
            dto.setOutcome(invite.getStatus().name());
            dto.setDate(invite.getCreatedAt()); // Add date if missing
            history.add(dto);
        });

        requests.forEach(request -> {
            InteractionHistoryDTO dto = new InteractionHistoryDTO();
            dto.setInteractionType("RECEIVED_REQUEST");
            dto.setPlayerId(request.getRequestedBy().getId());
            dto.setPlayerName(request.getRequestedBy().getName());
            dto.setPlayerAvatar(request.getRequestedBy().getAvatarUrl());
            dto.setOutcome(request.getStatus().name());
            dto.setDate(request.getCreatedAt()); // Add date if missing
            history.add(dto);
        });

        // 4. Sắp xếp theo ngày mới nhất và trả về
        history.sort(
                Comparator.comparing(InteractionHistoryDTO::getDate, Comparator.nullsLast(Comparator.reverseOrder())));
        return history;
    }

    // --- Private Helper Methods ---

    private Team findTeamAndVerifyLeader(Long teamId, User user) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found with id: " + teamId));

        teamMemberRepository.findByTeamAndUserAndStatus(team, user, TeamMemberStatus.ACTIVE)
                .filter(member -> member.getRole() == TeamMemberRole.LEADER)
                .orElseThrow(() -> new ForbiddenException("Action allowed for team leader only."));

        return team;
    }

    private JoinRequestDTO toJoinRequestDTO(JoinTeamRequest request) {
        JoinRequestDTO dto = new JoinRequestDTO();
        dto.setId(request.getId());
        dto.setRequesterId(request.getRequestedBy().getId());
        dto.setRequesterName(request.getRequestedBy().getName());
        dto.setRequesterAvatar(request.getRequestedBy().getAvatarUrl());
        dto.setCreatedAt(request.getCreatedAt());
        dto.setExpiredAt(request.getExpiredAt());
        // Thêm message nếu cần
        return dto;
    }
}
