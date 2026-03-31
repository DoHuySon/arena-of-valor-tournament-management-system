package com.g96.base.service;

import java.util.List;

import com.g96.base.dto.tournament.referee.TournamentRefereeDTO;
import com.g96.base.dto.tournament.referee.RefereeAssignedMatchDTO;

public interface ITournamentRefereeService {
    
    List<TournamentRefereeDTO> getTournamentReferees(Long tournamentId, Long userId, String userRole);
    
    TournamentRefereeDTO addTournamentReferee(Long tournamentId, String email, Long creatorUserId, String userRole);
    
    void cloneRefereeWithDisabledStatus(Long tournamentId, String email);
    
    List<RefereeAssignedMatchDTO> getActiveMatchesByReferee(Long refereeId);
    
    void removeRefereeFromTournament(Long tournamentId, Long refereeId, Long creatorUserId, String userRole);
    
    void reactivateReferee(Long tournamentId, Long refereeId, Long creatorUserId, String userRole);
    
    void disableRefereesOnTournamentFinish(Long tournamentId);
}
