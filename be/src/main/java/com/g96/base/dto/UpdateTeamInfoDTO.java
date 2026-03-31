package com.g96.base.dto;

import lombok.Data;

@Data
public class UpdateTeamInfoDTO {
    // Tên mới của đội (có thể null nếu chỉ cập nhật logo)
    private String name;

    // URL logo mới của đội (có thể null nếu chỉ cập nhật tên)
    private String logoUrl;
}