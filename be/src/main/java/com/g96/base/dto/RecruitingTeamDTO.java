package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RecruitingTeamDTO {
    private Long id; // team id (không phải registration id)
    private String name; // team name
    private String logoUrl; // team logo
    private Integer members; // số lượng thành viên hiện tại
    private Integer totalSlots; // tổng số chỗ (thường là 5)
    private String description; // mô tả đội
    private java.util.Set<com.g96.base.enums.Position> positionsNeeded; // các vị trí đang tuyển
    private TeamCaptainDTO captain; // thông tin đội trưởng
    private Boolean hasRequestSent; // User đã gửi yêu cầu chưa
    private String requestStatus; // Status của request: PENDING, ACCEPTED, DECLINED, EXPIRED, BLOCKED
}
