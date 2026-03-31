package com.g96.base.mapper;

import org.springframework.stereotype.Component;

import com.g96.base.dto.TournamentRuleDTO;
import com.g96.base.model.TournamentRule;

@Component
public class TournamentRuleMapper {

    public TournamentRuleDTO toDTO(TournamentRule rule) {
        if (rule == null) {
            return null;
        }

        TournamentRuleDTO dto = new TournamentRuleDTO();
        dto.setId(rule.getId());
        if (rule.getTournament() != null) {
            dto.setTournamentId(rule.getTournament().getId());
        }
        dto.setRuleKey(rule.getRuleKey());
        dto.setRuleType(rule.getRuleType());
        dto.setValue(rule.getValue());
        dto.setDescription(rule.getDescription());
        dto.setIsRequired(rule.getIsRequired());
        dto.setCreatedAt(rule.getCreatedAt());

        return dto;
    }

    public TournamentRule toEntity(TournamentRuleDTO dto) {
        if (dto == null) {
            return null;
        }

        TournamentRule rule = new TournamentRule();
        rule.setId(dto.getId());
        rule.setRuleKey(dto.getRuleKey());
        rule.setRuleType(dto.getRuleType());
        rule.setValue(dto.getValue());
        rule.setDescription(dto.getDescription());
        rule.setIsRequired(dto.getIsRequired());
        rule.setCreatedAt(dto.getCreatedAt());

        return rule;
    }
}
