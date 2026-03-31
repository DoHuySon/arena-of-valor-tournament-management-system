package com.g96.base.dto;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

@Data
public class TeamDetailDTO {
    private Long id;
    private String name;
    private String description;
    private String logoUrl;
    @JsonProperty("isRecruiting")
    private boolean isRecruiting;
    private java.util.Set<com.g96.base.enums.Position> positionsNeeded;
    private String recruitmentMessage;

    private List<MyTeamMemberDTO> members; // Danh sách các thành viên
    private Integer officialCount; // Số lượng thành viên chính thức
    private Boolean hasLeader; // Có đội trưởng hay không
    // Tournament registration info
    private LocalDateTime registrationCloseDate; // Thời hạn đăng ký giải đấu
}
