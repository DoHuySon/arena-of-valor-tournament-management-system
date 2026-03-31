package com.g96.base.mapper;

import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.g96.base.dto.TournamentDTO;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration.RegistrationStatus;
import com.g96.base.repository.TournamentRegistrationRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class TournamentMapper {

    private final TournamentPrizeMapper prizeMapper;
    private final TournamentRegulationMapper regulationMapper;
    private final TournamentRuleMapper ruleMapper;
    private final TournamentTimelineMapper timelineMapper;
    private final TournamentRegistrationRepository tournamentRegistrationRepository;

    public TournamentDTO toDTO(Tournament tournament) {
        if (tournament == null)
            return null;

        TournamentDTO dto = new TournamentDTO();
        dto.setId(tournament.getId());
        dto.setTitle(tournament.getTitle());
        dto.setOngoingStartDate(tournament.getOngoingStartDate());
        dto.setEndDate(tournament.getEndDate());
        dto.setPublishDate(tournament.getPublishDate());
        dto.setRegistrationOpenDate(tournament.getRegistrationOpenDate());
        dto.setRegistrationCloseDate(tournament.getRegistrationCloseDate());
        dto.setOrganizationUnit(tournament.getOrganizationUnit());
        dto.setBannerUrl(tournament.getBannerUrl());
        dto.setDescription(tournament.getDescription());
        dto.setNumberOfTeam(tournament.getNumberOfTeam());
        dto.setCreatedByUserId(tournament.getCreatedBy().getId());
        dto.setRequestDate(tournament.getRequestDate());

        // Đếm số đội đã CONFIRMED (status = CONFIRMED trong tournament_registrations)
        try {
            dto.setRegisteredTeamsCount((int) tournamentRegistrationRepository.countByTournamentAndStatus(
                tournament, 
                RegistrationStatus.CONFIRMED
            ));
        } catch (Exception e) {
            dto.setRegisteredTeamsCount(0); // Default to 0 if error
        }
        
        dto.setCompetitionLocation(tournament.getCompetitionLocation());
        dto.setRegistrationFee(tournament.getRegistrationFee());
        dto.setStatus(tournament.getStatus());
        if (tournament.getSeason() != null) {
            dto.setSeasonId(tournament.getSeason().getId());
            dto.setSeason(tournament.getSeason());
        }
        
        // Map createdBy user ID
        if (tournament.getCreatedBy() != null) {
            dto.setCreatedByUserId(tournament.getCreatedBy().getId());
        }

        if (tournament.getPrizes() != null)
            dto.setPrizes(
                tournament.getPrizes().stream()
                    .map(prizeMapper::toDTO)
                    .collect(Collectors.toList())
            );

        if (tournament.getRegulations() != null)
            dto.setRegulations(
                tournament.getRegulations().stream()
                    .map(regulationMapper::toDTO)
                    .collect(Collectors.toList())
            );

        if (tournament.getRule() != null)
            dto.setTournamentRules(
                tournament.getRule().stream()
                    .map(ruleMapper::toDTO)
                    .collect(Collectors.toList())
            );

        if (tournament.getTimelines() != null)
            dto.setTimelines(
                tournament.getTimelines().stream()
                    .map(timelineMapper::toDTO)
                    .collect(Collectors.toList())
            );
        return dto;
    }

    public Tournament toEntity(TournamentDTO dto) {
        if (dto == null)
            return null;

        Tournament tournament = new Tournament();
        tournament.setId(dto.getId());
        tournament.setTitle(dto.getTitle());
        tournament.setOngoingStartDate(dto.getOngoingStartDate());
        tournament.setEndDate(dto.getEndDate());
        tournament.setPublishDate(dto.getPublishDate());
        tournament.setRegistrationOpenDate(dto.getRegistrationOpenDate());
        tournament.setRegistrationCloseDate(dto.getRegistrationCloseDate());
        tournament.setOrganizationUnit(dto.getOrganizationUnit());
        tournament.setBannerUrl(dto.getBannerUrl());
        tournament.setDescription(dto.getDescription());
        tournament.setNumberOfTeam(dto.getNumberOfTeam());
        tournament.setCompetitionLocation(dto.getCompetitionLocation());
        tournament.setRegistrationFee(dto.getRegistrationFee());
        tournament.setStatus(dto.getStatus());    
        return tournament;
    }
}
