package com.g96.base.dto.bracket;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BracketConfig {
    private String name;
    private Boolean preferByeForSeededTeams;
    private String seedingMethod; // "TopSeedVsBottomSeed", "Random"
    private List<TeamNodeDTO> seedTeams;
    private Float randomFactor;
}
