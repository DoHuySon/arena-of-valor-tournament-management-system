package com.g96.base.service;

import java.util.List;

import com.g96.base.dto.referee.MatchRefereeAssignmentsRequest;
import com.g96.base.dto.referee.MatchRefereeDTO;
import com.g96.base.dto.tournament.referee.TournamentRefereeDTO;

public interface IMatchRefereeService {
    List<TournamentRefereeDTO> getTournamentReferees(Long tournamentId);

    void updateMatchReferees(Long tournamentId, List<MatchRefereeDTO> referees);

    List<MatchRefereeDTO> getMatchReferees(Long tournamentId);

    List<MatchRefereeDTO> previewMatchReferees(Long tournamentId, MatchRefereeAssignmentsRequest request);
}
