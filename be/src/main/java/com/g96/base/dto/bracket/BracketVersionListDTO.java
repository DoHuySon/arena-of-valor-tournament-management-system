package com.g96.base.dto.bracket;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BracketVersionListDTO {
    private Long id;
    private String name;
    private int teamCount;
    private int rounds;
    @JsonProperty("isOfficial")
    private boolean isOfficial;
}
