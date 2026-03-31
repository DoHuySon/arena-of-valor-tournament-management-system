package com.g96.base.service;

import com.g96.base.dto.EligibleResponse;
import com.g96.base.dto.TeamEligibilityReviewDTO;

public interface IEligibilityService {
    EligibleResponse checkUserEligibility(Long userId, Long tournamentId);

    EligibleResponse checkUserEligibilityExcludingCurrentTeam(Long userId, Long tournamentId, Long currentTeamId);

    TeamEligibilityReviewDTO checkTeamEligibilityForTournament(Long teamId, Long tournamentId);

    EligibleResponse checkUserEligibilityForTeam(Long userId, Long tournamentId);
}
