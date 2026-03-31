package com.g96.base.dto.match;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeamInfoDTO {
    private Long registrationId;
    private String teamName;
    private String logoUrl;
}
