package com.g96.base.dto;

import com.g96.base.enums.Position;
import com.g96.base.enums.TeamMemberRole;
import com.g96.base.model.TournamentRoster;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentRosterDTO {
    private Long id;
    private Long userId;
    private String userName;
    private String userEmail;
    private String userAvatar;
    private String realName;
    private String gameId;
    private Position position;
    private TeamMemberRole role;

    public static TournamentRosterDTO fromEntity(TournamentRoster roster) {
        if (roster == null) {
            return null;
        }

        return TournamentRosterDTO.builder()
                .id(roster.getId())
                .userId(roster.getUser() != null ? roster.getUser().getId() : null)
                .userName(roster.getUser() != null ? roster.getUser().getUsername() : null)
                .userEmail(roster.getUser() != null ? roster.getUser().getEmail() : null)
                .userAvatar(roster.getUser() != null ? roster.getUser().getAvatarUrl() : null)
                .realName(roster.getRealName())
                .gameId(roster.getGameId())
                .position(roster.getPosition())
                .role(roster.getRole())
                .build();
    }
}
