package com.g96.base.service.Impl;

import com.g96.base.dto.publicbracket.BracketPublishStatusDTO;
import com.g96.base.dto.publicbracket.PublicBracketTreeDTO;
import com.g96.base.dto.publicbracket.PublicBracketTreeNodeDTO;
import com.g96.base.dto.publicbracket.PublicScheduleDTO;
import com.g96.base.dto.publicbracket.PublicTeamDTO;
import com.g96.base.enums.ChildPosition;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Bracket;
import com.g96.base.model.BracketRound;
import com.g96.base.model.BracketVersion;
import com.g96.base.model.Match;
import com.g96.base.model.MatchRelation;
import com.g96.base.model.MatchSchedule;
import com.g96.base.model.ScheduleVersion;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.repository.BracketRepository;
import com.g96.base.repository.BracketRoundRepository;
import com.g96.base.repository.BracketVersionRepository;
import com.g96.base.repository.MatchRelationRepository;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.ScheduleVersionRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.service.IPublicBracketService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PublicBracketService implements IPublicBracketService {

    private final TournamentRepository tournamentRepository;
    private final BracketRepository bracketRepository;
    private final BracketVersionRepository bracketVersionRepository;
    private final BracketRoundRepository bracketRoundRepository;
    private final MatchRepository matchRepository;
    private final MatchRelationRepository matchRelationRepository;
    private final ScheduleVersionRepository scheduleVersionRepository;
    private final TournamentRegistrationRepository tournamentRegistrationRepository;

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE;
    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");

    @Override
    @Transactional(readOnly = true)
    public BracketPublishStatusDTO getBracketPublishStatus(Long tournamentId) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found with ID: " + tournamentId));

        Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);

        BracketPublishStatusDTO.BracketPublishStatusDTOBuilder builder = BracketPublishStatusDTO.builder()
                .tournamentId(tournament.getId())
                .tournamentName(tournament.getTitle())
                .tournamentStatus(tournament.getStatus())
                .startDate(tournament.getOngoingStartDate())
                .endDate(tournament.getEndDate())
                .organizationUnit(tournament.getOrganizationUnit())
                .competitionLocation(tournament.getCompetitionLocation())
                .bannerUrl(tournament.getBannerUrl());

        if (bracket != null) {
            builder.isBracketPublished(bracket.getIsBracketPublished() != null && bracket.getIsBracketPublished())
                    .isSchedulePublished(bracket.getIsSchedulePublished() != null && bracket.getIsSchedulePublished())
                    .publishedBracketVersionId(bracket.getBracketVersionId())
                    .publishedScheduleVersionId(bracket.getScheduleVersionId());
        } else {
            builder.isBracketPublished(false)
                    .isSchedulePublished(false)
                    .publishedBracketVersionId(null)
                    .publishedScheduleVersionId(null);
        }

        return builder.build();
    }

    @Override
    @Transactional(readOnly = true)
    public PublicBracketTreeDTO getBracketTree(Long tournamentId) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found with ID: " + tournamentId));

        Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
        if (bracket == null) {
            throw new IllegalStateException("Bracket is not published yet");
        }

        if (bracket.getIsBracketPublished() == null || !bracket.getIsBracketPublished()) {
            throw new IllegalStateException("Bracket is not published yet");
        }

        Long publishedBracketVersionId = bracket.getBracketVersionId();
        if (publishedBracketVersionId == null) {
            throw new IllegalStateException("Bracket is not published yet");
        }

        BracketVersion bracketVersion = bracketVersionRepository.findById(publishedBracketVersionId)
                .orElseThrow(() -> new NotFoundException("Published bracket version not found"));

        // Get root match (round 1)
        List<BracketRound> rounds = bracketRoundRepository
                .findByBracketVersion_IdOrderByRoundNumberAsc(bracketVersion.getId());

        if (rounds.isEmpty()) {
            return PublicBracketTreeDTO.builder()
                    .totalTeams(0)
                    .totalRounds(0)
                    .byeCount(0)
                    .root(null)
                    .build();
        }

        BracketRound firstRound = rounds.get(0);
        List<Match> rootMatches = matchRepository.findByBracketRound_Id(firstRound.getId());

        if (rootMatches.isEmpty()) {
            return PublicBracketTreeDTO.builder()
                    .totalTeams(0)
                    .totalRounds(0)
                    .byeCount(0)
                    .root(null)
                    .build();
        }

        Match rootMatch = rootMatches.get(0);

        // Convert to public tree node
        PublicBracketTreeNodeDTO rootNode = convertMatchToPublicNode(rootMatch);

        // Calculate statistics
        List<TournamentRegistration> confirmedTeams = tournamentRegistrationRepository
                .findByTournamentAndStatusIn(tournament, List.of(TournamentRegistration.RegistrationStatus.CONFIRMED));
        int totalTeams = confirmedTeams.size();
        int roundCount = rounds.size();

        // Count bye matches
        int byeCount = 0;
        for (BracketRound round : rounds) {
            List<Match> matches = matchRepository.findByBracketRound_Id(round.getId());
            for (Match match : matches) {
                if (match.isBye()) {
                    byeCount++;
                }
            }
        }

        return PublicBracketTreeDTO.builder()
                .totalTeams(totalTeams)
                .totalRounds(roundCount)
                .byeCount(byeCount)
                .root(rootNode)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PublicScheduleDTO> getSchedules(Long tournamentId) {
        tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found with ID: " + tournamentId));

        Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
        if (bracket == null) {
            throw new IllegalStateException("Schedule is not published yet");
        }

        if (bracket.getIsSchedulePublished() == null || !bracket.getIsSchedulePublished()) {
            throw new IllegalStateException("Schedule is not published yet");
        }

        Long publishedScheduleVersionId = bracket.getScheduleVersionId();
        if (publishedScheduleVersionId == null) {
            throw new IllegalStateException("Schedule is not published yet");
        }

        ScheduleVersion scheduleVersion = scheduleVersionRepository.findById(publishedScheduleVersionId)
                .orElseThrow(() -> new NotFoundException("Published schedule version not found"));

        List<MatchSchedule> matchSchedules = scheduleVersion.getMatchSchedules();
        if (matchSchedules == null) {
            return new ArrayList<>();
        }

        return matchSchedules.stream()
                .map(this::convertMatchScheduleToPublicSchedule)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public PublicBracketTreeNodeDTO getMatchDetails(Long tournamentId, Long matchId) {
        tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found with ID: " + tournamentId));

        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new NotFoundException("Match not found with ID: " + matchId));

        // Verify match belongs to tournament
        BracketRound round = match.getBracketRound();
        if (round == null || round.getBracket() == null ||
            !round.getBracket().getTournament().getId().equals(tournamentId)) {
            throw new IllegalArgumentException("Match does not belong to the specified tournament");
        }

        return convertMatchToPublicNode(match);
    }

    private PublicBracketTreeNodeDTO convertMatchToPublicNode(Match match) {
        if (match == null) {
            return null;
        }

        // For matches that are in progress, set null scores to 0
        Integer scoreA = match.getScoreTeamA();
        Integer scoreB = match.getScoreTeamB();

        if (match.getStatus() == com.g96.base.enums.MatchStatus.running) {
            scoreA = (scoreA == null) ? 0 : scoreA;
            scoreB = (scoreB == null) ? 0 : scoreB;
        }

        PublicBracketTreeNodeDTO.PublicBracketTreeNodeDTOBuilder builder = PublicBracketTreeNodeDTO.builder()
                .id(match.getId())
                .roundNumber(match.getBracketRound().getRoundNumber())
                .isBye(match.isBye())
                .state(match.getStatus())
                .scoreA(scoreA)
                .scoreB(scoreB)
                .finishType(match.getFinishType());

        // Convert teams
        if (match.getTeamA() != null) {
            builder.teamA(convertRegistrationToPublicTeam(match.getTeamA()));
        }

        if (match.getTeamB() != null) {
            builder.teamB(convertRegistrationToPublicTeam(match.getTeamB()));
        }

        if (match.getWinner() != null) {
            builder.winnerId(match.getWinner().getId());
        }

        // Recursively process children through MatchRelation
        List<MatchRelation> childRelations = matchRelationRepository.findByParentMatch_Id(match.getId());
        for (MatchRelation relation : childRelations) {
            if (relation.getChildPosition() == ChildPosition.LEFT) {
                builder.leftChild(convertMatchToPublicNode(relation.getChildMatch()));
            } else if (relation.getChildPosition() == ChildPosition.RIGHT) {
                builder.rightChild(convertMatchToPublicNode(relation.getChildMatch()));
            }
        }

        return builder.build();
    }

    private PublicTeamDTO convertRegistrationToPublicTeam(TournamentRegistration registration) {
        if (registration == null) {
            return null;
        }

        return PublicTeamDTO.builder()
                .id(registration.getId())
                .name(registration.getTeamName())
                .logoUrl(registration.getTeamLogoUrl())
                .build();
    }

    private PublicScheduleDTO convertMatchScheduleToPublicSchedule(MatchSchedule matchSchedule) {
        if (matchSchedule == null) {
            return null;
        }

        PublicScheduleDTO.PublicScheduleDTOBuilder builder = PublicScheduleDTO.builder()
                .matchId(matchSchedule.getMatch().getId());

        if (matchSchedule.getMatchDate() != null) {
            builder.date(matchSchedule.getMatchDate().format(DATE_FORMATTER));
        }

        if (matchSchedule.getStartTime() != null) {
            builder.time(matchSchedule.getStartTime().format(TIME_FORMATTER));
        }

        builder.location(matchSchedule.getLocation());

        return builder.build();
    }
}
