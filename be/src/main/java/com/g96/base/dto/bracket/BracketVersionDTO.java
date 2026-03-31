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
public class BracketVersionDTO {
    private BracketTreeDTO tree;
    private List<TeamNodeDTO> poolTeams;
    private BracketConfig config;
}
