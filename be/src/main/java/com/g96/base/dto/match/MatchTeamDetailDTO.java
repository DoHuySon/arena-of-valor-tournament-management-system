package com.g96.base.dto.match;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchTeamDetailDTO {
    // ID team hiển thị cho FE (hiện tại trùng với registrationId)
    private Long id;
    private String name;
    private Integer score;
    // ID đăng ký trong giải (TournamentRegistration)
    private Long registrationId;
}

