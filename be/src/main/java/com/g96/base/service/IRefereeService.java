package com.g96.base.service;

import java.util.List;

import com.g96.base.dto.referee.MatchResultRequest;
import com.g96.base.dto.referee.MatchResultDTO;
import com.g96.base.dto.referee.MatchResultListDTO;
import com.g96.base.dto.referee.MemberCheckInDTO;
import com.g96.base.dto.referee.RefereeMatchDTO;
import com.g96.base.dto.referee.TeamCheckInDTO;
import com.g96.base.dto.referee.TeamRosterDTO;
import com.g96.base.model.TournamentReferee;

public interface IRefereeService {
    
    List<RefereeMatchDTO> getMyMatches(Long refereeId);
    
    List<RefereeMatchDTO> getMyMatchesFromMultipleTournaments(List<TournamentReferee> tournamentReferees);
    
    void startMatch(Long matchId);
    
    void finishMatch(com.g96.base.dto.referee.FinishMatchRequest request);
    
    void updateMatchResult(MatchResultRequest request);
    
    void saveMatchResult(MatchResultDTO request, Long refereeId);
    
    List<MatchResultListDTO> getMatchResults(Long matchId);
    
    List<TeamRosterDTO> getTeamRoster(Long tournamentRegistrationId);
    
    // Check-in methods
    List<TeamCheckInDTO> getTeamsForCheckIn(Long refereeId);
    
    List<TeamCheckInDTO> getTeamsForCheckInFromMultipleTournaments(List<TournamentReferee> tournamentReferees);
    
    List<TeamCheckInDTO> getTeamsForCheckInByDate(List<TournamentReferee> tournamentReferees, String date);
    
    List<MemberCheckInDTO> getTeamMembersForCheckIn(Long registrationId);
}