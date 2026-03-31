package com.g96.base.service;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;

import com.g96.base.dto.ChampionDTO;
import com.g96.base.dto.TournamentActionAlertDTO;
import com.g96.base.dto.TournamentCreateDTO;
import com.g96.base.dto.TournamentDTO;
import com.g96.base.dto.TournamentParticipationDTO;
import com.g96.base.dto.TournamentPrizeResultDTO;
import com.g96.base.dto.UpdateTournamentStatusRequest;
import com.g96.base.enums.TournamentStatus;
import com.g96.base.model.Tournament;

public interface ITournamentService {
    Tournament createTournament(TournamentCreateDTO dto);

    List<TournamentDTO> getRecentTournaments();

    List<TournamentDTO> getUpcomingTournaments();

    List<TournamentActionAlertDTO> getActionAlerts();

    List<TournamentDTO> getFinishedTournaments();

    TournamentDTO getTournamentById(Long id);

    List<String> getBanners();

    List<TournamentDTO> getAllTournaments();

    Tournament updateTournament(Long id, TournamentDTO dto, MultipartFile file);

    void deleteTournament(Long id);

    List<TournamentPrizeResultDTO> getTournamentPrizeResults(Long tournamentId);

    TournamentDTO cloneTournament(Long sourceId, TournamentDTO dto, MultipartFile file);

    void cancelTournament(Long tournamentId, String reason);

    // Removed getPendingApprovalTournaments methods as PENDING_APPROVAL status is no longer used

    TournamentDTO updateStatus(Long id, UpdateTournamentStatusRequest request);

    List<TournamentDTO> getTournamentsByCreatedBy(Long userId);

    TournamentStatus getTournamentStatus(Long tournamentId);

    List<TournamentParticipationDTO> getTournamentsByParticipantId(Long userId);

    ChampionDTO getTournamentChampion(Long tournamentId);

    List<com.g96.base.dto.TournamentWithSoloPlayersDTO> getTournamentsWithMostSoloPlayers(int limit);

    List<com.g96.base.dto.TournamentRecommendationDTO> getRecommendedTournaments(Long teamId, int limit);
    
    /**
     * Check if tournament can be finished (all matches are completed)
     * @param tournamentId the tournament ID
     * @return Map with keys: canFinish (boolean), totalMatches (int), finishedMatches (int)
     */
    Map<String, Object> canFinishTournament(Long tournamentId);
    
    /**
     * Check if tournament can be started (has bracket and schedule)
     * @param tournamentId the tournament ID
     * @return Map with keys: canStart (boolean), message (String)
     */
    Map<String, Object> canStartTournament(Long tournamentId);
}
