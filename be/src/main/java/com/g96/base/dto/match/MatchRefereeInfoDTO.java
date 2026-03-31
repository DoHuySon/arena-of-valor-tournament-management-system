package com.g96.base.dto.match;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchRefereeInfoDTO {
    private Long id;
    private String name;
    private String phoneNumber;
}

