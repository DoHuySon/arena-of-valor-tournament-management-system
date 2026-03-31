package com.g96.base.dto.publicbracket;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublicTeamDTO {
    private Long id;
    private String name;
    private String logoUrl;
}

