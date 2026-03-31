package com.g96.base.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.GlobalMatchResultDTO;
import com.g96.base.dto.MatchResultDTO;
import com.g96.base.enums.MatchStatus;
import com.g96.base.mapper.MatchMapper;
import com.g96.base.model.Match;
import com.g96.base.repository.MatchRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MatchResultService {

    private final MatchRepository matchRepository;
    private final MatchMapper matchMapper;

    @Transactional(readOnly = true)
    public List<MatchResultDTO> getTournamentMatches(Long tournamentId) {
        List<Match> matches = matchRepository.findByTournamentIdWithDetails(tournamentId);

        return matches.stream()
                .filter(match -> match.getTeamA() != null && match.getTeamB() != null
                        && match.getBracketRound().getBracket().getIsSchedulePublished())
                .map(matchMapper::toMatchResultDTO)
                .collect(Collectors.toList());
    }

    /**
     * Get all matches across all tournaments with optional status filtering.
     * Optimized for global match results page with tournament info included.
     */
    @Transactional(readOnly = true)
    public List<GlobalMatchResultDTO> getGlobalMatches(List<MatchStatus> statuses) {
        // Fetch all matches with published schedules
        List<Match> matches = matchRepository.findAllWithTournamentInfo();

        return matches.stream()
                .filter(match -> {
                    // Basic filters
                    if (match.getTeamA() == null || match.getTeamB() == null) {
                        return false;
                    }
                    if (match.getBracketRound() == null ||
                            match.getBracketRound().getBracket() == null ||
                            !match.getBracketRound().getBracket().getIsSchedulePublished()) {
                        return false;
                    }

                    // Status filter (if provided)
                    if (statuses != null && !statuses.isEmpty()) {
                        return statuses.contains(match.getStatus());
                    }

                    return true;
                })
                .map(matchMapper::toGlobalMatchResultDTO)
                .collect(Collectors.toList());
    }

    public MatchResultDTO mapToDTO(Match match) {
        return matchMapper.toMatchResultDTO(match);
    }
}
