package com.g96.base.service.Impl;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.g96.base.dto.SuggestInviteDTO;
import com.g96.base.enums.TeamMemberStatus;
import com.g96.base.model.RestResponse;
import com.g96.base.model.Team;
import com.g96.base.model.TeamMember;
import com.g96.base.model.User;
import com.g96.base.repository.TeamInviteRepository;
import com.g96.base.repository.TeamMemberRepository;
import com.g96.base.repository.TeamRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.ISuggestionService;

@Service
public class SuggestionService implements ISuggestionService {

    @Autowired
    private TeamMemberRepository teamMemberRepository;

    @Autowired
    private TeamInviteRepository teamInviteRepository;

    @Autowired
    private TeamRepository teamRepository;

    @Autowired
    private UserRepository userRepository;

    @Override
    public RestResponse<List<SuggestInviteDTO>> getInvitees(Long teamId) {
        List<SuggestInviteDTO> suggestions = new ArrayList<>();

        try {
            // tìm member cũ
            Team team = teamRepository.findById(teamId)
                    .orElseThrow(() -> new RuntimeException("Team not found"));

            List<TeamMember> oldMembers = teamMemberRepository.findAllByTeamAndStatus(team, TeamMemberStatus.LEFT);
            oldMembers.addAll(teamMemberRepository.findAllByTeamAndStatus(team, TeamMemberStatus.REMOVED));

            for (TeamMember member : oldMembers) {
                User user = member.getUser();

                // boolean hasTournamentExperience = tournamentTeamMemberRepository
                //         .existsByUserIdAndStatus(user.getId(), MemberStatus.ACTIVE);

                // sủa lại logic đề xuất, k dùng teamMember repo nữa
                boolean hasTournamentExperience = true;

                if (hasTournamentExperience) {
                    SuggestInviteDTO suggestion = new SuggestInviteDTO();
                    suggestion.setEmail(user.getEmail());
                    suggestion.setName(user.getName());
                    suggestion.setAvatarUrl(user.getAvatarUrl());
                    suggestions.add(suggestion);
                    // break;
                }
            }

            // 2. Tìm reject và expire và ko bị trùng
            List<String> eligibleEmails = teamInviteRepository
                    .findEmailsWithLatestDeclinedOrExpiredInvites(teamId);

            // Lọc những thg nào trong team ra
            for (String email : eligibleEmails) {
                User userFromEmail = userRepository.findByEmail(email);
                if (userFromEmail == null) {
                    continue;
                }

                boolean isCurrentMember = teamMemberRepository.findByUserAndTeamAndStatus(
                        userFromEmail, team, TeamMemberStatus.ACTIVE).isPresent();

                if (!isCurrentMember) {
                    SuggestInviteDTO suggestion = new SuggestInviteDTO();
                    suggestion.setEmail(email);
                    suggestion.setName(userFromEmail.getName());
                    suggestion.setAvatarUrl(userFromEmail.getAvatarUrl());
                    suggestions.add(suggestion);
                }
            }

            RestResponse<List<SuggestInviteDTO>> response = new RestResponse<>();
            response.setCode(200);
            response.setMessage("Success");
            response.setData(suggestions);
            return response;
        } catch (Exception e) {
            RestResponse<List<SuggestInviteDTO>> response = new RestResponse<>();
            response.setCode(500);
            response.setMessage("Failed to get invitee suggestions: " + e.getMessage());
            return response;
        }
    }
}
