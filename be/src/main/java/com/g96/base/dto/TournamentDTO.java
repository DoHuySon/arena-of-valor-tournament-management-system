package com.g96.base.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.g96.base.enums.TournamentStatus;
import com.g96.base.model.Season;


public class TournamentDTO {
    private Long id;

    private String title;
    private LocalDate ongoingStartDate;
    private LocalDate endDate;
    private LocalDateTime publishDate;
    private LocalDateTime registrationOpenDate;
    private LocalDateTime registrationCloseDate;
    private TournamentStatus status;
    private String organizationUnit;
    private String bannerUrl;
    private String description;
    private Integer numberOfTeam;
    private Integer registeredTeamsCount; 
    private String competitionLocation;
    private Long registrationFee;
    private Long seasonId;
    private Season season;
    private Long createdByUserId;
    private LocalDateTime requestDate;

    private List<TournamentPrizeDTO> prizes;
    private List<TournamentRegulationDTO> regulations;
    private List<TournamentRuleDTO> tournamentRules;
    private List<TournamentTimelineDTO> timelines;
    private List<CloneRefereeDTO> referees;

    public LocalDateTime getRequestDate() { return requestDate; }
    public void setRequestDate(LocalDateTime requestDate) { this.requestDate = requestDate; }
    public Long getCreatedByUserId() { return createdByUserId; }
    public void setCreatedByUserId(Long createdByUserId) { this.createdByUserId = createdByUserId; }
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public LocalDate getOngoingStartDate() { return ongoingStartDate; }
    public void setOngoingStartDate(LocalDate ongoingStartDate) { this.ongoingStartDate = ongoingStartDate; }

    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }

    public LocalDateTime getPublishDate() { return publishDate; }
    public void setPublishDate(LocalDateTime publishDate) { this.publishDate = publishDate; }

    public LocalDateTime getRegistrationOpenDate() { return registrationOpenDate; }
    public void setRegistrationOpenDate(LocalDateTime registrationOpenDate) { this.registrationOpenDate = registrationOpenDate; }

    public LocalDateTime getRegistrationCloseDate() { return registrationCloseDate; }
    public void setRegistrationCloseDate(LocalDateTime registrationCloseDate) { this.registrationCloseDate = registrationCloseDate; }

    public TournamentStatus getStatus() { return status; }
    public void setStatus(TournamentStatus status) { this.status = status; }

    public String getOrganizationUnit() { return organizationUnit; }
    public void setOrganizationUnit(String organizationUnit) { this.organizationUnit = organizationUnit; }

    public String getBannerUrl() { return bannerUrl; }
    public void setBannerUrl(String bannerUrl) { this.bannerUrl = bannerUrl; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Integer getNumberOfTeam() { return numberOfTeam; }
    public void setNumberOfTeam(Integer numberOfTeam) { this.numberOfTeam = numberOfTeam; }

    public Integer getRegisteredTeamsCount() { return registeredTeamsCount; }
    public void setRegisteredTeamsCount(Integer registeredTeamsCount) { this.registeredTeamsCount = registeredTeamsCount; }

    public String getCompetitionLocation() { return competitionLocation; }
    public void setCompetitionLocation(String competitionLocation) { this.competitionLocation = competitionLocation; }

    public Long getRegistrationFee() { return registrationFee; }
    public void setRegistrationFee(Long registrationFee) { this.registrationFee = registrationFee; }

    public Long getSeasonId() { return seasonId; }
    public void setSeasonId(Long seasonId) { this.seasonId = seasonId; }

    public Season getSeason() { return season; }
    public void setSeason(Season season) { this.season = season; }

  public List<TournamentPrizeDTO> getPrizes() { return prizes; }
    public void setPrizes(List<TournamentPrizeDTO> prizes) { this.prizes = prizes; }

    public List<TournamentRegulationDTO> getRegulations() { return regulations; }
    public void setRegulations(List<TournamentRegulationDTO> regulations) { this.regulations = regulations; }

    public List<TournamentRuleDTO> getTournamentRules() { return tournamentRules; }
    public void setTournamentRules(List<TournamentRuleDTO> tournamentRules) { this.tournamentRules = tournamentRules; }

    public List<TournamentTimelineDTO> getTimelines() { return timelines; }
    public void setTimelines(List<TournamentTimelineDTO> timelines) { this.timelines = timelines; }
    
    public List<CloneRefereeDTO> getReferees() { return referees; }
    public void setReferees(List<CloneRefereeDTO> referees) { this.referees = referees; }
}
