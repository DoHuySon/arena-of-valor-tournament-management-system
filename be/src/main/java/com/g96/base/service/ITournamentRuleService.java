package com.g96.base.service;

import com.g96.base.dto.ValidationResult;

public interface ITournamentRuleService {
    ValidationResult ruleTeam(int tournamentId, int teamId);
    long ruleRefunded(long tournamentId);
    long ruleMinTeam(long tournamentId);
    boolean ruleMinTeamExist(long tournamentId);
}
