package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeamCaptainDTO {
    private Long id; // user id
    private String name; // tên người chơi
    private String avatar; // avatar URL
    private Boolean isCaptain; // luôn true cho captain
}
