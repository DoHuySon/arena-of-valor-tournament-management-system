package com.g96.base.service.Impl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.g96.base.dto.ChampionDTO;
import com.g96.base.dto.CloneRefereeDTO;
import com.g96.base.dto.TournamentActionAlertDTO;
import com.g96.base.dto.TournamentCreateDTO;
import com.g96.base.dto.TournamentDTO;
import com.g96.base.dto.TournamentParticipationDTO;
import com.g96.base.dto.TournamentPrizeResultDTO;
import com.g96.base.dto.TournamentRegistrationDTO;
import com.g96.base.dto.TournamentWithSoloPlayersDTO;
import com.g96.base.dto.UpdateTournamentStatusRequest;
import com.g96.base.enums.TeamMemberStatus;
import com.g96.base.enums.TournamentStatus;
import com.g96.base.mapper.TournamentMapper;
import com.g96.base.mapper.TournamentPrizeMapper;
import com.g96.base.mapper.TournamentRegulationMapper;
import com.g96.base.mapper.TournamentTimelineMapper;
import com.g96.base.model.Bracket;
import com.g96.base.model.Match;
import com.g96.base.model.Season;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentPrize;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegulation;
import com.g96.base.model.TournamentRoster;
import com.g96.base.model.TournamentRule;
import com.g96.base.model.TournamentTimeline;
import com.g96.base.model.User;
import com.g96.base.repository.BracketRepository;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.SeasonRepository;
import com.g96.base.repository.TournamentPrizeRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRegulationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.repository.TournamentRuleRepository;
import com.g96.base.repository.TournamentTimelineRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IMailService;
import com.g96.base.service.INotificationService;
import com.g96.base.service.ITournamentRefereeService;
import com.g96.base.service.ITournamentService;
import com.g96.base.util.Events;
import com.g96.base.enums.TeamMemberRole;

@Service
public class TournamentService implements ITournamentService {
    private final UserRepository userRepository;
    private final TournamentRepository tournamentRepository;
    private final TournamentMapper tournamentMapper;
    private final SeasonRepository seasonRepository;
    private final CloudinaryService cloudinaryService;
    private final TournamentPrizeMapper prizeMapper;
    private final TournamentRegulationMapper regulationMapper;
    private final TournamentTimelineMapper timelineMapper;
    private final TournamentPrizeRepository prizeRepository;
    private final TournamentRegulationRepository regulationRepository;
    private final TournamentTimelineRepository timelineRepository;
    private final TournamentRuleRepository ruleRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final BracketRepository bracketRepository;
    private final MatchRepository matchRepository;
    private final IMailService mailService;
    private final TournamentRosterRepository rosterRepository;
    private final TournamentRegistrationRepository tournamentRegistrationRepository;
    private final ITournamentRefereeService tournamentRefereeService;
    private final com.g96.base.repository.TournamentWaitingListRepository tournamentWaitingListRepository;
    private final com.g96.base.repository.TeamRepository teamRepository;
    private final com.g96.base.repository.TeamMemberRepository teamMemberRepository;
    private final TournamentPrizeRepository tournamentPrizeRepository;
    private final INotificationService notificationService;
    private final com.g96.base.repository.MatchScheduleRepository matchScheduleRepository;

    public TournamentService(
            UserRepository userRepository,
            TournamentRepository tournamentRepository,
            TournamentMapper tournamentMapper,
            SeasonRepository seasonRepository,
            CloudinaryService cloudinaryService,
            TournamentPrizeMapper prizeMapper,
            TournamentRegulationMapper regulationMapper,
            TournamentTimelineMapper timelineMapper,
            TournamentPrizeRepository prizeRepository,
            TournamentRegulationRepository regulationRepository,
            TournamentTimelineRepository timelineRepository,
            TournamentRuleRepository ruleRepository,
            ApplicationEventPublisher eventPublisher,
            BracketRepository bracketRepository,
            MatchRepository matchRepository,
            IMailService mailService,
            TournamentRosterRepository rosterRepository,
            TournamentRegistrationRepository tournamentRegistrationRepository,
            ITournamentRefereeService tournamentRefereeService,
            com.g96.base.repository.TournamentWaitingListRepository tournamentWaitingListRepository,
            com.g96.base.repository.TeamRepository teamRepository,
            com.g96.base.repository.TeamMemberRepository teamMemberRepository,
            TournamentPrizeRepository tournamentPrizeRepository,
            INotificationService notificationService,
            com.g96.base.repository.MatchScheduleRepository matchScheduleRepository) {
        this.userRepository = userRepository;
        this.tournamentRepository = tournamentRepository;
        this.tournamentMapper = tournamentMapper;
        this.seasonRepository = seasonRepository;
        this.cloudinaryService = cloudinaryService;
        this.prizeMapper = prizeMapper;
        this.regulationMapper = regulationMapper;
        this.timelineMapper = timelineMapper;
        this.prizeRepository = prizeRepository;
        this.regulationRepository = regulationRepository;
        this.timelineRepository = timelineRepository;
        this.ruleRepository = ruleRepository;
        this.eventPublisher = eventPublisher;
        this.bracketRepository = bracketRepository;
        this.matchRepository = matchRepository;
        this.mailService = mailService;
        this.rosterRepository = rosterRepository;
        this.tournamentRegistrationRepository = tournamentRegistrationRepository;
        this.tournamentRefereeService = tournamentRefereeService;
        this.tournamentWaitingListRepository = tournamentWaitingListRepository;
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.tournamentPrizeRepository = tournamentPrizeRepository;
        this.notificationService = notificationService;
        this.matchScheduleRepository = matchScheduleRepository;
    }

    /**
     * Validate tournament data for update operations - skip date validations if dates haven't changed
     */
    private void validateTournamentDataForUpdate(Tournament existingTournament, String title, String organizationUnit, String competitionLocation,
            LocalDate startDate, LocalDate endDate, LocalDateTime publishDate,
            LocalDateTime registrationOpenDate, LocalDateTime registrationCloseDate,
            Long registrationFee, Long excludeTournamentId) {
        
        // Validate basic fields (title, organization unit, location, fee)
        validateBasicFields(title, organizationUnit, competitionLocation, registrationFee, excludeTournamentId);
        
        // Only validate dates if they have changed
        boolean startDateChanged = startDate != null && !startDate.equals(existingTournament.getOngoingStartDate());
        boolean endDateChanged = endDate != null && !endDate.equals(existingTournament.getEndDate());
        boolean publishDateChanged = publishDate != null && !publishDate.equals(existingTournament.getPublishDate());
        boolean regOpenDateChanged = registrationOpenDate != null && !registrationOpenDate.equals(existingTournament.getRegistrationOpenDate());
        boolean regCloseDateChanged = registrationCloseDate != null && !registrationCloseDate.equals(existingTournament.getRegistrationCloseDate());
        
        // If any date has changed, validate the date relationships
        if (startDateChanged || endDateChanged || publishDateChanged || regOpenDateChanged || regCloseDateChanged) {
            // Use existing dates if not provided or not changed
            LocalDate finalStartDate = startDate != null ? startDate : existingTournament.getOngoingStartDate();
            LocalDate finalEndDate = endDate != null ? endDate : existingTournament.getEndDate();
            LocalDateTime finalPublishDate = publishDate != null ? publishDate : existingTournament.getPublishDate();
            LocalDateTime finalRegOpenDate = registrationOpenDate != null ? registrationOpenDate : existingTournament.getRegistrationOpenDate();
            LocalDateTime finalRegCloseDate = registrationCloseDate != null ? registrationCloseDate : existingTournament.getRegistrationCloseDate();
            
            validateDateRelationships(finalStartDate, finalEndDate, finalPublishDate, finalRegOpenDate, finalRegCloseDate);
        }
    }

    /**
     * Validate tournament data for create/clone operations
     */
    private void validateTournamentData(String title, String organizationUnit, String competitionLocation,
            LocalDate startDate, LocalDate endDate, LocalDateTime publishDate,
            LocalDateTime registrationOpenDate, LocalDateTime registrationCloseDate,
            Long registrationFee, Long excludeTournamentId) {
        
        validateBasicFields(title, organizationUnit, competitionLocation, registrationFee, excludeTournamentId);
        validateDateRelationships(startDate, endDate, publishDate, registrationOpenDate, registrationCloseDate);
    }

    /**
     * Validate basic fields (title, organization unit, location, registration fee)
     */
    private void validateBasicFields(String title, String organizationUnit, String competitionLocation,
            Long registrationFee, Long excludeTournamentId) {
        // Validate title - check for duplicate names but exclude current tournament
        // when updating
        try {
            List<Tournament> t = tournamentRepository.findByTitle(title);
            if (t != null && !t.isEmpty()) {
                // If we're updating (excludeTournamentId is not null), exclude the current
                // tournament from the check
                if (excludeTournamentId != null) {
                    boolean hasDuplicate = t.stream()
                            .anyMatch(tournament -> !tournament.getId().equals(excludeTournamentId));
                    if (hasDuplicate) {
                        throw new IllegalArgumentException("Tên giải đấu bị trùng. Vui lòng chọn tên khác");
                    }
                } else {
                    // For create operations, any existing tournament with the same name is a
                    // duplicate
                    throw new IllegalArgumentException("Tên giải đấu bị trùng. Vui lòng chọn tên khác");
                }
            }
        } catch (IllegalArgumentException e) {
            throw e; // Re-throw validation errors
        } catch (Exception e) {
            throw new IllegalArgumentException("Lỗi khi kiểm tra giải đấu trùng tên: " + e.getMessage());
        }

        // Validate organization unit
        if (organizationUnit != null && !organizationUnit.isEmpty()
                && !organizationUnit.equals(organizationUnit.trim())) {
            throw new IllegalArgumentException("Đơn vị tổ chức không được có khoảng trắng ở đầu hoặc cuối");
        }
        if (organizationUnit != null && !organizationUnit.isEmpty() && organizationUnit.trim().isEmpty()) {
            throw new IllegalArgumentException("Đơn vị tổ chức không được để trống hoặc chỉ toàn khoảng trắng");
        }

        // Validate competition location
        if (competitionLocation != null && !competitionLocation.isEmpty()
                && !competitionLocation.equals(competitionLocation.trim())) {
            throw new IllegalArgumentException("Địa điểm thi đấu không được có khoảng trắng ở đầu hoặc cuối");
        }
        if (competitionLocation != null && !competitionLocation.isEmpty() && competitionLocation.trim().isEmpty()) {
            throw new IllegalArgumentException("Địa điểm thi đấu không được để trống hoặc chỉ toàn khoảng trắng");
        }

        // Validate registration fee
        if (registrationFee != null && registrationFee < 0) {
            throw new IllegalArgumentException("Lệ phí đăng ký không được là số âm");
        }
    }

    /**
     * Validate date relationships
     */
    private void validateDateRelationships(LocalDate startDate, LocalDate endDate, LocalDateTime publishDate,
            LocalDateTime registrationOpenDate, LocalDateTime registrationCloseDate) {
        if (startDate != null && endDate != null) {
            if (!startDate.isBefore(endDate)) {
                throw new IllegalArgumentException("Ngày bắt đầu phải trước ngày kết thúc");
            }

            // Validate publishDate
            if (publishDate != null) {
                LocalDateTime endDateTime = endDate.atStartOfDay();

                if (registrationOpenDate != null && !publishDate.isBefore(registrationOpenDate)) {
                    throw new IllegalArgumentException("Ngày công bố phải trước ngày mở đăng ký");
                }

                if (registrationCloseDate != null && !publishDate.isBefore(registrationCloseDate)) {
                    throw new IllegalArgumentException("Ngày công bố phải trước ngày đóng đăng ký");
                }

                if (!publishDate.isBefore(endDateTime)) {
                    throw new IllegalArgumentException("Ngày công bố phải trước ngày kết thúc");
                }
            }

            // Validate registrationOpenDate
            if (registrationOpenDate != null) {
                if (publishDate != null && !registrationOpenDate.isAfter(publishDate)) {
                    throw new IllegalArgumentException("Ngày mở đăng ký phải sau ngày công bố");
                }

                if (registrationCloseDate != null && !registrationOpenDate.isBefore(registrationCloseDate)) {
                    throw new IllegalArgumentException("Ngày mở đăng ký phải trước ngày đóng đăng ký");
                }
            }

            // Validate registrationCloseDate
            if (registrationCloseDate != null && registrationOpenDate != null) {
                if (!registrationCloseDate.isAfter(registrationOpenDate)) {
                    throw new IllegalArgumentException("Ngày đóng đăng ký phải sau ngày mở đăng ký");
                }
            }
        }
    }

    @Transactional
    public Tournament createTournament(TournamentCreateDTO dto) {
        validateTournamentData(dto.getTitle(),
                dto.getOrganizationUnit(),
                dto.getCompetitionLocation(),
                dto.getOngoingStartDate(),
                dto.getEndDate(),
                dto.getPublishDate(),
                dto.getRegistrationOpenDate(),
                dto.getRegistrationCloseDate(),
                dto.getRegistrationFee(),
                null);
        Tournament tournament = new Tournament();
        tournament.setTitle(dto.getTitle());
        tournament.setOngoingStartDate(dto.getOngoingStartDate());
        tournament.setEndDate(dto.getEndDate());
        tournament.setOrganizationUnit(dto.getOrganizationUnit());
        tournament.setBannerUrl(dto.getBannerUrl());
        tournament.setDescription(dto.getDescription());
        tournament.setNumberOfTeam(dto.getNumberOfTeam());
        tournament.setCompetitionLocation(dto.getCompetitionLocation());
        tournament.setPublishDate(dto.getPublishDate());
        tournament.setRegistrationOpenDate(dto.getRegistrationOpenDate());
        tournament.setRegistrationCloseDate(dto.getRegistrationCloseDate());
        tournament.setRegistrationFee(dto.getRegistrationFee());
        tournament.setStatus(TournamentStatus.PLANNING);
        tournament.setRequestDate(LocalDateTime.now());
        User createdBy = userRepository.findById(dto.getCreatedByUserId())
                .orElseThrow(() -> new IllegalArgumentException("User not found with id: " + dto.getCreatedByUserId()));

        tournament.setCreatedBy(createdBy);
        // Fetch Season entity
        Season season = seasonRepository.findById(dto.getSeasonId())
                .orElseThrow(() -> new IllegalArgumentException("Season not found with ID: " + dto.getSeasonId()));
        tournament.setSeason(season);

        // Save Tournament first to get its ID
        Tournament savedTournament = tournamentRepository.save(tournament);

        // Map and save Prizes
        if (dto.getPrizes() != null && !dto.getPrizes().isEmpty()) {
            for (TournamentCreateDTO.PrizeDTO prizeDTO : dto.getPrizes()) {
                TournamentPrize prize = TournamentPrize.builder()
                        .tournament(savedTournament)
                        .rank(prizeDTO.getRank())
                        .prizeName(prizeDTO.getPrizeName())
                        .amount(prizeDTO.getAmount())
                        .description(prizeDTO.getDescription())
                        .build();
                prizeRepository.save(prize);
            }
        }

        // Map and save Timelines
        if (dto.getTimelines() != null && !dto.getTimelines().isEmpty()) {
            for (TournamentCreateDTO.TimelineDTO timelineDTO : dto.getTimelines()) {
                TournamentTimeline timeline = TournamentTimeline.builder()
                        .tournament(savedTournament)
                        .title(timelineDTO.getTitle())
                        .startDate(timelineDTO.getStartDate())
                        .endDate(timelineDTO.getEndDate())
                        .build();
                timelineRepository.save(timeline);
            }
        }

        // Map and save Regulations
        if (dto.getRegulations() != null && !dto.getRegulations().isEmpty()) {
            for (TournamentCreateDTO.RegulationDTO regulationDTO : dto.getRegulations()) {
                TournamentRegulation regulation = TournamentRegulation.builder()
                        .tournament(savedTournament)
                        .ruleTitle(regulationDTO.getRuleTitle())
                        .ruleContent(regulationDTO.getRuleContent())
                        .build();
                regulationRepository.save(regulation);
            }
        }

        // Map and save Rules
        if (dto.getRules() != null && !dto.getRules().isEmpty()) {
            for (TournamentCreateDTO.RuleDTO ruleDTO : dto.getRules()) {
                TournamentRule rule = TournamentRule.builder()
                        .tournament(savedTournament)
                        .ruleKey(ruleDTO.getRuleKey())
                        .ruleType(ruleDTO.getRuleType())
                        .value(ruleDTO.getValue())
                        .description(ruleDTO.getDescription())
                        .isRequired(ruleDTO.getIsRequired() != null ? ruleDTO.getIsRequired() : false) // Gán mặc định
                                                                                                       // false
                        .createdAt(LocalDate.now())
                        .build();
                ruleRepository.save(rule);
            }
        }
        return savedTournament;
    }

    public List<TournamentDTO> getRecentTournaments() {
        List<Tournament> tournaments = new ArrayList<>();

        tournaments.addAll(
                tournamentRepository.findByStatusOrderByRegistrationOpenDateDesc(TournamentStatus.REGISTRATION_OPEN));
        tournaments.addAll(tournamentRepository.findByStatusOrderByRegistrationOpenDateDesc(TournamentStatus.ONGOING));
        tournaments.addAll(
                tournamentRepository.findByStatusOrderByRegistrationOpenDateDesc(TournamentStatus.REGISTRATION_CLOSE));

        return tournaments.stream()
                .sorted(Comparator
                        .comparing(Tournament::getOngoingStartDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .reversed())
                .map(tournamentMapper::toDTO)
                .collect(Collectors.toList());
    }

    public List<TournamentDTO> getUpcomingTournaments() {
        List<Tournament> tournaments = tournamentRepository
                .findByStatusOrderByRegistrationOpenDateDesc(TournamentStatus.UPCOMING);

        return tournaments.stream()
                .sorted(Comparator.comparing(Tournament::getOngoingStartDate,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .map(tournamentMapper::toDTO)
                .collect(Collectors.toList());
    }

    public List<TournamentDTO> getFinishedTournaments() {
        List<Tournament> tournaments = tournamentRepository.findByStatusOrderByEndDateDesc(TournamentStatus.FINISHED);
        return tournaments.stream()
                .map(tournamentMapper::toDTO)
                .collect(Collectors.toList());
    }

    public TournamentDTO getTournamentById(Long id) {
        Tournament tournament = tournamentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Tournament not found with id: " + id));
        return tournamentMapper.toDTO(tournament);
    }

    public List<String> getBanners() {
        List<Tournament> ongoingTournaments = tournamentRepository
                .findByStatusOrderByRegistrationOpenDateDesc(TournamentStatus.REGISTRATION_OPEN);
        return ongoingTournaments.stream()
                .map(Tournament::getBannerUrl)
                .collect(Collectors.toList());
    }

    public List<TournamentDTO> getAllTournaments() {
        List<Tournament> tournaments = tournamentRepository.findAll();

        return tournaments.stream()
                .map(tournament -> {
                    TournamentDTO dto = tournamentMapper.toDTO(tournament);

                    // Season
                    Season season = tournament.getSeason();
                    if (season != null) {
                        dto.setSeasonId(season.getId());
                        dto.setSeason(season);
                    }

                    // Prizes, Regulations, Timelines (nếu bạn đã map sẵn trong TournamentMapper)
                    return dto;
                })
                .collect(Collectors.toList());
    }

    public List<TournamentActionAlertDTO> getActionAlerts() {
        List<Tournament> registrationClosedTournaments = tournamentRepository
                .findByStatusOrderByRegistrationOpenDateDesc(TournamentStatus.REGISTRATION_CLOSE);

        // Thêm giải đấu PLANNING thiếu thông tin
        List<Tournament> planningTournaments = tournamentRepository
                .findByStatusOrderByRegistrationOpenDateDesc(TournamentStatus.PLANNING);

        // Kết hợp cả hai danh sách
        List<Tournament> allAlertTournaments = new ArrayList<>();
        allAlertTournaments.addAll(registrationClosedTournaments);
        allAlertTournaments.addAll(planningTournaments);

        return allAlertTournaments.stream()
                .map(tournament -> {
                    List<String> alerts = new ArrayList<>();
                    boolean hasBracket = false;
                    boolean hasMatches = false;

                    // Kiểm tra thông tin thiếu cho PLANNING
                    if (tournament.getStatus() == TournamentStatus.PLANNING) {
                        boolean hasMissingInfo = false;
                        List<String> missingTabs = new ArrayList<>();

                        if (tournament.getPrizes() == null || tournament.getPrizes().isEmpty()) {
                            missingTabs.add("Giải thưởng");
                            hasMissingInfo = true;
                        }
                        if (tournament.getRegulations() == null || tournament.getRegulations().isEmpty()) {
                            missingTabs.add("Thể lệ");
                            hasMissingInfo = true;
                        }
                        if (tournament.getRule() == null || tournament.getRule().isEmpty()) {
                            missingTabs.add("Quy định");
                            hasMissingInfo = true;
                        }
                        if (tournament.getTimelines() == null || tournament.getTimelines().isEmpty()) {
                            missingTabs.add("Lịch trình");
                            hasMissingInfo = true;
                        }

                        if (hasMissingInfo) {
                            alerts.add("Thiếu thông tin: " + String.join(", ", missingTabs));
                        }
                    }

                    // Kiểm tra Bracket và Schedule cho REGISTRATION_CLOSE
                    if (tournament.getStatus() == TournamentStatus.REGISTRATION_CLOSE) {
                        try {
                            Optional<Bracket> bracketOpt = bracketRepository.findByTournament(tournament);
                            if (bracketOpt.isEmpty()) {
                                alerts.add("Chưa tạo Bracket");
                            } else {
                                hasBracket = true;
                                Bracket bracket = bracketOpt.get();

                                // Lấy tất cả matches trong bracket
                                List<Match> matches = matchRepository
                                        .findByBracketRound_Bracket_IdOrderByBracketRound_RoundNumberAscMatchOrderAsc(
                                                bracket.getId());

                                // Filter non-bye and non-placeholder matches
                                List<Match> realMatches = matches.stream()
                                        .filter(match -> !match.isBye() && !match.isPlaceholder())
                                        .collect(Collectors.toList());

                                if (!realMatches.isEmpty()) {
                                    hasMatches = true;

                                    // Kiểm tra xem tất cả các trận đấu thực tế có lịch thi đấu không
                                    boolean allMatchesHaveSchedule = true;
                                    for (Match match : realMatches) {
                                        Optional<com.g96.base.model.MatchSchedule> scheduleOpt = matchScheduleRepository
                                                .findByMatch_Id(match.getId());
                                        if (!scheduleOpt.isPresent()) {
                                            allMatchesHaveSchedule = false;
                                            break;
                                        }
                                    }

                                    if (!allMatchesHaveSchedule) {
                                        alerts.add("Chưa đủ lịch thi đấu");
                                    }
                                }
                            }
                        } catch (Exception e) {
                            System.err.println("Error checking bracket/schedule for tournament " + tournament.getId() + ": " + e.getMessage());
                            e.printStackTrace();
                            // Skip this check if error occurs
                        }
                    }

                    // Kiểm tra các team chưa thanh toán dựa trên status trong
                    // tournament_registrations
                    // PENDING = chưa thanh toán, CONFIRMED = đã thanh toán
                    List<TournamentRegistration> allRegistrations = tournamentRegistrationRepository
                            .findByTournamentId(tournament.getId());

                    long totalTeamsCount = allRegistrations.size();

                    // Đếm số team có status PENDING (chưa thanh toán)
                    long unpaidTeamsCount = allRegistrations.stream()
                            .filter(registration -> registration
                                    .getStatus() == TournamentRegistration.RegistrationStatus.PENDING)
                            .count();

                    if (unpaidTeamsCount > 0) {
                        alerts.add(String.format("Có %d/%d đội chưa thanh toán lệ phí", unpaidTeamsCount,
                                totalTeamsCount));
                    }

                    // Chỉ trả về nếu có alerts
                    if (!alerts.isEmpty()) {
                        return TournamentActionAlertDTO.builder()
                                .tournamentId(tournament.getId())
                                .tournamentTitle(tournament.getTitle())
                                .alerts(alerts)
                                .hasBracket(hasBracket)
                                .hasMatches(hasMatches)
                                .pendingTeamsCount((int) unpaidTeamsCount)
                                .totalTeamsCount((int) totalTeamsCount)
                                .build();
                    }
                    return null;
                })
                .filter(alert -> alert != null)
                .collect(Collectors.toList());
    }

    @Transactional(rollbackFor = Exception.class)
    public Tournament updateTournament(Long id, TournamentDTO dto, MultipartFile file) {
        try {
            System.out.println("Starting update for tournament ID: " + id);

            // Find tournament first to avoid detached entity issues
            Tournament tournament = tournamentRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Tournament not found with id: " + id));

            System.out.println("Found tournament: " + tournament.getTitle());

            // Validate basic requirements
            if (dto.getTitle() == null || dto.getTitle().trim().isEmpty())
                throw new IllegalArgumentException("Title is required and cannot be empty.");
            if (dto.getOngoingStartDate() == null || dto.getEndDate() == null)
                throw new IllegalArgumentException("Ongoing start date and end date are required.");
            if (dto.getNumberOfTeam() == null || dto.getNumberOfTeam() <= 0)
                throw new IllegalArgumentException("Number of teams must be positive.");

            // Validate tournament data using update-specific validation 
            // (only validates dates if they have changed)
            validateTournamentDataForUpdate(
                    tournament,
                    dto.getTitle(),
                    dto.getOrganizationUnit(),
                    dto.getCompetitionLocation(),
                    dto.getOngoingStartDate(),
                    dto.getEndDate(),
                    dto.getPublishDate(),
                    dto.getRegistrationOpenDate(),
                    dto.getRegistrationCloseDate(),
                    dto.getRegistrationFee(),
                    id);

            // Validate registration fee update - không cho sửa lệ phí khi giải đấu đã mở
            // đăng ký
            if (tournament.getStatus() == TournamentStatus.REGISTRATION_OPEN
                    || tournament.getStatus() == TournamentStatus.REGISTRATION_CLOSE
                    || tournament.getStatus() == TournamentStatus.ONGOING) {
                if (dto.getRegistrationFee() != null
                        && !dto.getRegistrationFee().equals(tournament.getRegistrationFee())) {
                    throw new IllegalArgumentException(
                            "Không thể thay đổi lệ phí đăng ký khi giải đấu đã mở đăng ký, đóng đăng ký hoặc đang thi đấu");
                }
            }

            // Season
            Season season = seasonRepository.findById(dto.getSeasonId())
                    .orElseThrow(() -> new IllegalArgumentException("Season not found with id: " + dto.getSeasonId()));

            // Upload banner if new file exists
            if (file != null && !file.isEmpty()) {
                try {
                    if (tournament.getBannerUrl() != null && !tournament.getBannerUrl().isBlank()) {
                        try {
                            cloudinaryService.deleteImage(tournament.getBannerUrl()).join();
                        } catch (Exception e) {
                            System.err.println("Warning: failed to delete old banner - " + e.getMessage());
                        }
                    }

                    String imageUrl = cloudinaryService.uploadImage(file).join();
                    tournament.setBannerUrl(imageUrl);
                } catch (Exception e) {
                    throw new RuntimeException("Failed to update banner: " + e.getMessage(), e);
                }
            }

            // Update tournament info
            tournament.setTitle(dto.getTitle().trim());
            tournament.setOngoingStartDate(dto.getOngoingStartDate());
            tournament.setEndDate(dto.getEndDate());
            tournament.setPublishDate(dto.getPublishDate());
            tournament.setRegistrationOpenDate(dto.getRegistrationOpenDate());
            tournament.setRegistrationCloseDate(dto.getRegistrationCloseDate());

            // Kiểm tra nếu status được chuyển thành FINISHED thì disable tất cả referees
            TournamentStatus oldStatus = tournament.getStatus();
            tournament.setStatus(dto.getStatus());

            if (oldStatus != TournamentStatus.FINISHED && dto.getStatus() == TournamentStatus.FINISHED) {
                try {
                    tournamentRefereeService.disableRefereesOnTournamentFinish(tournament.getId());
                } catch (Exception e) {
                    System.err
                            .println("Warning: Failed to disable referees when tournament finished: " + e.getMessage());
                }
            }

            tournament.setSeason(season);
            tournament.setOrganizationUnit(dto.getOrganizationUnit());
            tournament.setDescription(dto.getDescription());
            tournament.setNumberOfTeam(dto.getNumberOfTeam());
            tournament.setCompetitionLocation(dto.getCompetitionLocation());
            tournament.setRegistrationFee(dto.getRegistrationFee());

            // Update prizes
            if (tournament.getPrizes() == null) {
                tournament.setPrizes(new ArrayList<>());
            }
            tournament.getPrizes().clear();
            if (dto.getPrizes() != null && !dto.getPrizes().isEmpty()) {
                System.out.println("Processing " + dto.getPrizes().size() + " prizes");
                List<TournamentPrize> newPrizes = dto.getPrizes().stream()
                        .map(prizeDTO -> {
                            TournamentPrize prize = prizeMapper.toEntity(prizeDTO, tournament);
                            prize.setTournament(tournament); // Ensure bidirectional relationship
                            return prize;
                        })
                        .collect(Collectors.toList());
                tournament.getPrizes().addAll(newPrizes);
            }

            // Update regulations
            if (tournament.getRegulations() == null) {
                tournament.setRegulations(new ArrayList<>());
            }
            tournament.getRegulations().clear();
            if (dto.getRegulations() != null && !dto.getRegulations().isEmpty()) {
                System.out.println("Processing " + dto.getRegulations().size() + " regulations");
                List<TournamentRegulation> newRegulations = dto.getRegulations().stream()
                        .map(regulationDTO -> {
                            TournamentRegulation regulation = regulationMapper.toEntity(regulationDTO, tournament);
                            regulation.setTournament(tournament); // Ensure bidirectional relationship
                            return regulation;
                        })
                        .collect(Collectors.toList());
                tournament.getRegulations().addAll(newRegulations);
            }

            // Update tournament rules - Use safer approach
            System.out.println("========== TOURNAMENT RULES UPDATE ==========");

            // Delete all existing rules by tournament ID (safer approach)
            try {
                System.out.println("Deleting existing rules for tournament ID: " + tournament.getId());
                ruleRepository.deleteByTournamentId(tournament.getId());
                System.out.println("Successfully deleted existing rules");
            } catch (Exception e) {
                System.err.println("Error deleting rules: " + e.getMessage());
                e.printStackTrace();
            }

            // Clear the collection to avoid any stale data
            if (tournament.getRule() == null) {
                tournament.setRule(new ArrayList<>());
            } else {
                tournament.getRule().clear();
            }

            // Add new rules from DTO
            if (dto.getTournamentRules() != null && !dto.getTournamentRules().isEmpty()) {
                System.out.println("Processing " + dto.getTournamentRules().size() + " new tournament rules");

                // Log từng rule để debug
                for (int i = 0; i < dto.getTournamentRules().size(); i++) {
                    var ruleDTO = dto.getTournamentRules().get(i);
                    System.out.println(String.format("Rule %d: key=%s, type=%s, value=%s, isRequired=%s",
                            i + 1,
                            ruleDTO.getRuleKey(),
                            ruleDTO.getRuleType(),
                            ruleDTO.getValue(),
                            ruleDTO.getIsRequired()));
                }

                List<TournamentRule> newRules = dto.getTournamentRules().stream()
                        .map(ruleDTO -> {
                            TournamentRule rule = new TournamentRule();
                            rule.setTournament(tournament);
                            rule.setRuleKey(ruleDTO.getRuleKey());
                            rule.setRuleType(ruleDTO.getRuleType());
                            rule.setValue(ruleDTO.getValue());
                            rule.setDescription(ruleDTO.getDescription());
                            rule.setIsRequired(ruleDTO.getIsRequired() != null ? ruleDTO.getIsRequired() : false);
                            rule.setCreatedAt(LocalDate.now());

                            System.out.println(String.format("Created rule entity: %s = %s (required: %s)",
                                    rule.getRuleKey(), rule.getValue(), rule.getIsRequired()));

                            return rule;
                        })
                        .collect(Collectors.toList());

                tournament.getRule().addAll(newRules);
                System.out.println("Added " + newRules.size() + " rules to tournament");
            } else {
                System.out.println("No tournament rules in DTO");
            }
            System.out.println("===========================================");

            // Update timelines
            if (tournament.getTimelines() == null) {
                tournament.setTimelines(new ArrayList<>());
            }
            tournament.getTimelines().clear();
            if (dto.getTimelines() != null && !dto.getTimelines().isEmpty()) {
                System.out.println("Processing " + dto.getTimelines().size() + " timelines");
                List<TournamentTimeline> newTimelines = dto.getTimelines().stream()
                        .map(timelineDTO -> {
                            TournamentTimeline timeline = timelineMapper.toEntity(timelineDTO, tournament);
                            timeline.setTournament(tournament); // Ensure bidirectional relationship
                            return timeline;
                        })
                        .collect(Collectors.toList());
                tournament.getTimelines().addAll(newTimelines);
            }

            // Save all changes in one transaction
            System.out.println("Saving all changes to tournament");
            return tournamentRepository.saveAndFlush(tournament);

        } catch (Exception e) {
            System.err.println("Error updating tournament: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Lỗi khi cập nhật giải đấu: " + e.getMessage(), e);
        }
    }

    @Transactional
    public void deleteTournament(Long id) {
        Tournament tournament = tournamentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Tournament not found with id: " + id));

        if (tournament.getStatus() == TournamentStatus.FINISHED) {
            throw new IllegalStateException("Cannot delete a finished tournament.");
        }

        // Delete banner on Cloudinary
        if (tournament.getBannerUrl() != null && !tournament.getBannerUrl().isBlank()) {
            try {
                cloudinaryService.deleteImage(tournament.getBannerUrl()).join();
            } catch (Exception e) {
                System.err.println("Warning: failed to delete banner image - " + e.getMessage());
            }
        }

        // Cascade delete automatically removes prizes, regulations, timelines
        tournamentRepository.delete(tournament);
    }

    public List<TournamentPrizeResultDTO> getTournamentPrizeResults(Long tournamentId) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new RuntimeException("Tournament not found with id: " + tournamentId));

        if (tournament.getStatus() != TournamentStatus.FINISHED) {
            throw new IllegalStateException("Tournament has not finished yet");
        }

        return tournament.getPrizes().stream()
                .map(prize -> TournamentPrizeResultDTO.builder()
                        .tournamentTitle(tournament.getTitle())
                        .prizeName(prize.getPrizeName())
                        .amount(prize.getAmount())
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional(rollbackFor = Exception.class)
    public TournamentDTO cloneTournament(Long sourceId, TournamentDTO dto, MultipartFile file) {
        try {
            Tournament sourceTournament = tournamentRepository.findById(sourceId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy giải đấu với ID: " + sourceId));

            // Validate basic requirements
            if (dto.getTitle() == null || dto.getTitle().trim().isEmpty())
                throw new IllegalArgumentException("Title is required and cannot be empty.");
            if (dto.getOngoingStartDate() == null || dto.getEndDate() == null)
                throw new IllegalArgumentException("Ongoing start date and end date are required.");
            if (dto.getNumberOfTeam() == null || dto.getNumberOfTeam() <= 0)
                throw new IllegalArgumentException("Number of teams must be positive.");

            // Validate tournament data
            validateTournamentData(
                    dto.getTitle(),
                    dto.getOrganizationUnit(),
                    dto.getCompetitionLocation(),
                    dto.getOngoingStartDate(),
                    dto.getEndDate(),
                    dto.getPublishDate(),
                    dto.getRegistrationOpenDate(),
                    dto.getRegistrationCloseDate(),
                    dto.getRegistrationFee(),
                    null);

            // Lấy thông tin season mới
            Season season = seasonRepository.findById(dto.getSeasonId())
                    .orElseThrow(() -> new IllegalArgumentException("Season not found with id: " + dto.getSeasonId()));

            // Upload banner if new file exists
            String bannerUrl = sourceTournament.getBannerUrl();
            if (file != null && !file.isEmpty()) {
                try {
                    bannerUrl = cloudinaryService.uploadImage(file).join();
                } catch (Exception e) {
                    throw new RuntimeException("Failed to update banner: " + e.getMessage(), e);
                }
            }

            // Clone main tournament with new data
            // Use registration fee from DTO if provided, otherwise copy from source
            // tournament
            Long registrationFee = (dto.getRegistrationFee() != null)
                    ? dto.getRegistrationFee()
                    : sourceTournament.getRegistrationFee();

            // Clone tournament always starts with PLANNING status
            TournamentStatus status = TournamentStatus.PLANNING;

            // Get creator user from createdByUserId in DTO
            User createdBy = null;
            if (dto.getCreatedByUserId() != null) {
                createdBy = userRepository.findById(dto.getCreatedByUserId())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "User not found with id: " + dto.getCreatedByUserId()));
            }

            Tournament clonedTournament = Tournament.builder()
                    .title(dto.getTitle())
                    .ongoingStartDate(dto.getOngoingStartDate())
                    .endDate(dto.getEndDate())
                    .publishDate(dto.getPublishDate())
                    .registrationOpenDate(dto.getRegistrationOpenDate())
                    .registrationCloseDate(dto.getRegistrationCloseDate())
                    .status(status)
                    .season(season)
                    .createdBy(createdBy)
                    .organizationUnit(dto.getOrganizationUnit())
                    .bannerUrl(bannerUrl)
                    .description(dto.getDescription())
                    .numberOfTeam(dto.getNumberOfTeam())
                    .competitionLocation(dto.getCompetitionLocation())
                    .registrationFee(registrationFee)
                    .build();

            // Save tournament first to get ID
            Tournament tournament = tournamentRepository.save(clonedTournament);

            // Clone prizes with new data from DTO
            if (dto.getPrizes() != null && !dto.getPrizes().isEmpty()) {
                List<TournamentPrize> newPrizes = dto.getPrizes().stream()
                        .map(prizeDTO -> {
                            TournamentPrize prize = prizeMapper.toEntity(prizeDTO, tournament);
                            prize.setTournament(tournament);
                            return prize;
                        })
                        .collect(Collectors.toList());
                tournament.setPrizes(newPrizes);
            }

            // Clone regulations with new data from DTO
            if (dto.getRegulations() != null && !dto.getRegulations().isEmpty()) {
                List<TournamentRegulation> newRegulations = dto.getRegulations().stream()
                        .map(regulationDTO -> {
                            TournamentRegulation regulation = regulationMapper.toEntity(regulationDTO, tournament);
                            regulation.setTournament(tournament);
                            return regulation;
                        })
                        .collect(Collectors.toList());
                tournament.setRegulations(newRegulations);
            }

            // Clone tournament rules with new data from DTO
            if (dto.getTournamentRules() != null && !dto.getTournamentRules().isEmpty()) {
                System.out.println("Cloning " + dto.getTournamentRules().size() + " tournament rules");
                List<TournamentRule> newRules = dto.getTournamentRules().stream()
                        .map(ruleDTO -> {
                            TournamentRule rule = new TournamentRule();
                            rule.setTournament(tournament);
                            rule.setRuleKey(ruleDTO.getRuleKey());
                            rule.setRuleType(ruleDTO.getRuleType());
                            rule.setValue(ruleDTO.getValue());
                            rule.setDescription(ruleDTO.getDescription());
                            rule.setIsRequired(ruleDTO.getIsRequired() != null ? ruleDTO.getIsRequired() : false);
                            rule.setCreatedAt(LocalDate.now());

                            System.out.println(String.format("Cloned rule: %s = %s (required: %s)",
                                    rule.getRuleKey(), rule.getValue(), rule.getIsRequired()));

                            return rule;
                        })
                        .collect(Collectors.toList());
                tournament.setRule(newRules);
            }

            // Clone timelines with new data from DTO
            if (dto.getTimelines() != null && !dto.getTimelines().isEmpty()) {
                List<TournamentTimeline> newTimelines = dto.getTimelines().stream()
                        .map(timelineDTO -> {
                            TournamentTimeline timeline = timelineMapper.toEntity(timelineDTO, tournament);
                            timeline.setTournament(tournament);
                            return timeline;
                        })
                        .collect(Collectors.toList());
                tournament.setTimelines(newTimelines);
            }

            // Save tournament first to get ID
            Tournament savedTournament = tournamentRepository.saveAndFlush(tournament);

            // Clone referees with DISABLED status
            if (dto.getReferees() != null && !dto.getReferees().isEmpty()) {
                cloneReferees(savedTournament.getId(), dto.getReferees());
            }
            return tournamentMapper.toDTO(savedTournament);
        } catch (Exception e) {
            System.err.println("Error cloning tournament: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Lỗi khi sao chép giải đấu: " + e.getMessage(), e);
        }
    }

    @Transactional
    public void cancelTournament(Long tournamentId, String reason) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new RuntimeException("Tournament not found"));

        // Không cho phép hủy giải đang running (ONGOING)
        if (tournament.getStatus() == TournamentStatus.ONGOING) {
            throw new RuntimeException(
                    "Không thể hủy giải đấu đang diễn ra. Vui lòng kết thúc giải đấu trước khi hủy.");
        }

        // Không cho phép hủy giải đã kết thúc hoặc đã hủy
        if (tournament.getStatus() == TournamentStatus.FINISHED) {
            throw new RuntimeException("Không thể hủy giải đấu đã kết thúc.");
        }

        if (tournament.getStatus() == TournamentStatus.CANCELLED) {
            throw new RuntimeException("Giải đấu đã được hủy trước đó.");
        }

        tournament.setStatus(TournamentStatus.CANCELLED);
        tournament.setCancelledDate(LocalDateTime.now());
        tournament.setCancellationReason(reason);
        tournamentRepository.save(tournament);

        // Xử lý hoàn tiền trực tiếp (không dùng event)
        processRefundsForCancelledTournament(tournamentId);
    }

    /**
     * Xử lý hoàn tiền khi giải đấu bị hủy
     * - Set refundStatus = PENDING cho các registration đã CONFIRMED
     * - Gửi notification và email cho người thanh toán
     */
    private void processRefundsForCancelledTournament(Long tournamentId) {
        Tournament tournament = tournamentRepository.findById(tournamentId).orElse(null);
        if (tournament == null)
            return;

        List<TournamentRegistration> registrations = tournamentRegistrationRepository
                .findByTournamentIdAndStatus(
                        tournamentId,
                        TournamentRegistration.RegistrationStatus.CONFIRMED);

        System.out.println("Processing refunds for " + registrations.size() + " confirmed registrations");

        Long registrationFee = tournament.getRegistrationFee();
        boolean isFreeTournament = registrationFee == null || registrationFee <= 0;

        for (TournamentRegistration registration : registrations) {
            try {
                String tournamentName = tournament.getTitle();
                String teamName = registration.getTeamName() != null
                        ? registration.getTeamName()
                        : registration.getTeam().getName();

                // Tìm leader hoặc người thanh toán để gửi thông báo
                User userToNotify = findPayerOrLeader(registration);

                if (isFreeTournament) {
                    // Giải miễn phí: chỉ gửi thông báo hủy giải cho leader
                    if (userToNotify != null) {
                        java.util.Map<String, Object> vars = new java.util.HashMap<>();
                        vars.put("tournamentName", tournamentName);
                        vars.put("teamName", teamName);

                        java.util.Map<String, Object> data = new java.util.HashMap<>();
                        data.put("registrationId", registration.getId());
                        data.put("tournamentId", tournamentId);

                        notificationService.send(
                                userToNotify.getId(),
                                "TOURNAMENT_CANCELLED",
                                vars,
                                data,
                                "/tournaments/" + tournamentId,
                                true // Force email
                        );
                        System.out.println("Sent cancellation notification to " + userToNotify.getEmail());
                    }
                } else {
                    // Giải có phí: đánh dấu cần hoàn tiền và gửi thông báo
                    registration.setRefundStatus(TournamentRegistration.RefundStatus.PENDING);
                    tournamentRegistrationRepository.save(registration);
                    System.out.println("Marked registration " + registration.getId() + " for refund");

                    // Gửi thông báo yêu cầu cập nhật thông tin ngân hàng
                    if (userToNotify != null) {
                        java.util.Map<String, Object> vars = new java.util.HashMap<>();
                        vars.put("tournamentName", tournamentName);
                        vars.put("teamName", teamName);
                        vars.put("amount", registrationFee);

                        java.util.Map<String, Object> data = new java.util.HashMap<>();
                        data.put("registrationId", registration.getId());
                        data.put("tournamentId", tournamentId);

                        notificationService.send(
                                userToNotify.getId(),
                                "TOURNAMENT_CANCELLED_REFUND",
                                vars,
                                data,
                                "/user-profile?tab=personal",
                                true // Force email
                        );
                        System.out.println("Sent refund notification to " + userToNotify.getEmail());
                    }
                }
            } catch (Exception e) {
                System.err.println(
                        "Error processing refund for registration " + registration.getId() + ": " + e.getMessage());
                e.printStackTrace();
            }
        }
    }

    /**
     * Tìm người thanh toán (từ transaction SUCCESS) hoặc leader của đội
     */
    private User findPayerOrLeader(TournamentRegistration registration) {
        // Thử tìm người đã thanh toán thành công
        if (registration.getTransactions() != null && !registration.getTransactions().isEmpty()) {
            for (var tx : registration.getTransactions()) {
                if (tx.getStatus() == com.g96.base.model.Transaction.TransactionStatus.SUCCESS) {
                    return tx.getCreatedBy();
                }
            }
        }

        // Fallback: tìm leader trong roster
        List<TournamentRoster> rosters = rosterRepository.findByTournamentRegistrationId(registration.getId());
        for (TournamentRoster roster : rosters) {
            if (roster.getRole() == TeamMemberRole.LEADER) {
                return roster.getUser();
            }
        }

        // Final fallback: người tạo team
        return registration.getTeam().getCreatedBy();
    }

    // Removed getPendingApprovalTournaments methods as PENDING_APPROVAL status is
    // no longer used

    public TournamentDTO updateStatus(Long id, UpdateTournamentStatusRequest request) {
        String statusStr = request.getStatus();
        String reason = request.getReason();

        Tournament tournament = tournamentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy giải đấu: " + id));

        TournamentStatus newStatus;
        try {
            newStatus = TournamentStatus.valueOf(statusStr.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Trạng thái không hợp lệ: " + statusStr);
        }

        // Allow status updates without restrictions now that PENDING_APPROVAL is
        // removed
        tournament.setStatus(newStatus);
        Tournament saved = tournamentRepository.save(tournament);

        // Send notification email if needed (optional with reason)
        if (reason != null && !reason.trim().isEmpty()) {
            String creatorEmail = getCreatorEmail(tournament.getCreatedBy().getId());
            if (creatorEmail != null && !creatorEmail.isBlank()) {
                String subject = "Cập nhật trạng thái giải đấu";
                String reasonHtml = "<br><br><strong>Lý do:</strong><br>" + reason.replace("\n", "<br>");
                String content = String.format(
                        "<h3>Giải đấu của bạn đã được cập nhật</h3>" +
                                "<p>Giải đấu <strong>%s</strong> đã chuyển sang trạng thái <strong>%s</strong>.</p>%s" +
                                "<hr><p><a href='%s/tournaments/%d' style='color:#a78bfa; text-decoration:none'>Xem chi tiết giải đấu</a></p>",
                        saved.getTitle(),
                        newStatus.getDisplayName(),
                        reasonHtml,
                        getFrontendUrl(),
                        saved.getId());

                mailService.sendSimpleEmail(new String[] { creatorEmail }, subject, content);
            }
        }

        return tournamentMapper.toDTO(saved);
    }

    private String getCreatorEmail(Long userId) {
        if (userId == null)
            return null;
        try {
            User user = userRepository.findById(userId).orElse(null);
            return user != null ? user.getEmail() : null;
        } catch (Exception e) {
            return null;
        }
    }

    // gửi kèm mail
    private String getFrontendUrl() {
        return System.getenv("FRONTEND_URL") != null
                ? System.getenv("FRONTEND_URL")
                : "http://localhost:3000";
    }

    public List<TournamentDTO> getTournamentsByCreatedBy(Long userId) {
        if (userId == null || userId <= 0)
            throw new IllegalArgumentException("User ID không hợp lệ");
        ;
        List<Tournament> tournaments = tournamentRepository.findByCreatedById(userId);
        if (tournaments == null || tournaments.isEmpty())
            throw new IllegalArgumentException("Chưa tạo giải đấu nào");
        return tournaments.stream()
                .map(tournamentMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public TournamentStatus getTournamentStatus(Long tournamentId) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new RuntimeException("Tournament not found with id: " + tournamentId));
        return tournament.getStatus();
    }

    @Override
    public java.util.Map<String, Object> canFinishTournament(Long tournamentId) {
        // Get tournament to validate it exists
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new RuntimeException("Tournament not found with id: " + tournamentId));

        System.out.println("DEBUG canFinishTournament: Tournament status=" + tournament.getStatus());

        // Get bracket for the tournament
        Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);

        java.util.Map<String, Object> result = new java.util.HashMap<>();

        if (bracket == null) {
            // No bracket means no matches, cannot finish
            result.put("canFinish", false);
            result.put("totalMatches", 0);
            result.put("finishedMatches", 0);
            return result;
        }

        // Get all matches in the bracket
        List<Match> matches = matchRepository
                .findByBracketRound_Bracket_IdOrderByBracketRound_RoundNumberAscMatchOrderAsc(bracket.getId());

        System.out
                .println("DEBUG canFinishTournament: tournamentId=" + tournamentId + ", bracketId=" + bracket.getId());
        System.out.println("DEBUG: Total matches found: " + matches.size());

        // Filter out bye matches for counting
        List<Match> nonByeMatches = matches.stream()
                .filter(match -> !match.isBye())
                .collect(Collectors.toList());

        // Find the final match (highest round number, excluding bye matches)
        Optional<Match> finalMatch = nonByeMatches.stream()
                .max(Comparator.comparing(match -> match.getBracketRound().getRoundNumber()));

        long totalMatches = nonByeMatches.size(); // Count only non-bye matches
        long finishedMatches = nonByeMatches.stream()
                .filter(match -> match.getStatus() == com.g96.base.enums.MatchStatus.finished)
                .count();

        // Tournament can finish when the final match (non-bye) is finished
        boolean canFinish = finalMatch.isPresent() 
                && finalMatch.get().getStatus() == com.g96.base.enums.MatchStatus.finished;

        System.out.println("DEBUG: Total non-bye matches=" + totalMatches + ", Finished matches=" + finishedMatches);
        System.out.println("DEBUG: Final match status=" + 
                (finalMatch.isPresent() ? finalMatch.get().getStatus() : "N/A"));
        System.out.println("DEBUG: Final match is bye=" + 
                (finalMatch.isPresent() ? finalMatch.get().isBye() : "N/A"));
        System.out.println("DEBUG: canFinish=" + canFinish);

        result.put("canFinish", canFinish);
        result.put("totalMatches", (int) totalMatches);
        result.put("finishedMatches", (int) finishedMatches);

        return result;
    }

    @Override
    public java.util.Map<String, Object> canStartTournament(Long tournamentId) {
        java.util.Map<String, Object> result = new java.util.HashMap<>();
        
        try {
            // Check if tournament exists
            Tournament tournament = tournamentRepository.findById(tournamentId)
                    .orElseThrow(() -> new RuntimeException("Tournament not found with id: " + tournamentId));
            
            // Check if tournament has bracket
            Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
            if (bracket == null) {
                result.put("canStart", false);
                result.put("message", "Giải đấu chưa có bracket. Vui lòng tạo bracket trước khi bắt đầu.");
                return result;
            }
            
            // Check if bracket is published
            Boolean isBracketPublished = bracket.getIsBracketPublished();
            if (isBracketPublished == null || !isBracketPublished) {
                result.put("canStart", false);
                result.put("message", "Bracket chưa được publish. Vui lòng publish bracket trước khi bắt đầu.");
                return result;
            }
            
            // Check if schedule is published
            Boolean isSchedulePublished = bracket.getIsSchedulePublished();
            if (isSchedulePublished == null || !isSchedulePublished) {
                result.put("canStart", false);
                result.put("message", "Lịch thi đấu chưa được publish. Vui lòng publish lịch thi đấu trước khi bắt đầu.");
                return result;
            }
            
            // Both bracket and schedule are published, tournament can start
            result.put("canStart", true);
            result.put("message", "Giải đấu đã sẵn sàng để bắt đầu.");
            return result;
        } catch (Exception e) {
            System.err.println("ERROR in canStartTournament for tournament " + tournamentId + ": " + e.getMessage());
            e.printStackTrace();
            result.put("canStart", false);
            result.put("message", "Có lỗi xảy ra khi kiểm tra: " + e.getMessage());
            return result;
        }
    }

    public List<TournamentParticipationDTO> getTournamentsByParticipantId(Long userId) {
        List<TournamentRoster> rosters = rosterRepository.findByUserId(userId);

        if (rosters == null || rosters.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> registrationIds = rosters.stream()
                .map(TournamentRoster::getTournamentRegistration)
                .filter(Objects::nonNull)
                .map(TournamentRegistration::getId)
                .distinct()
                .collect(Collectors.toList());

        List<TournamentRegistration> registrations = tournamentRegistrationRepository.findAllByIdIn(registrationIds);

        return registrations.stream()
                .map(reg -> {
                    TournamentRegistrationDTO regDto = TournamentRegistrationDTO.fromEntity(reg);
                    Tournament tournament = reg.getTournament();

                    String tournamentStatusStr = tournament != null && tournament.getStatus() != null
                            ? tournament.getStatus().name()
                            : "UNKNOWN";

                    // Calculate achievement for FINISHED tournaments
                    String achievement = null;
                    if (tournament != null && tournament.getStatus() == TournamentStatus.FINISHED) {
                        achievement = calculateAchievement(tournament, reg);
                    }

                    return TournamentParticipationDTO.builder()
                            .registrationId(regDto.getId())
                            .tournamentId(regDto.getTournamentId())
                            .tournamentTitle(regDto.getTournamentTitle())
                            .tournamentBanner(tournament != null ? tournament.getBannerUrl() : null)
                            .tournamentStartDate(tournament != null && tournament.getRegistrationOpenDate() != null
                                    ? tournament.getRegistrationOpenDate().toLocalDate()
                                    : null)
                            .tournamentEndDate(tournament != null ? tournament.getEndDate() : null)
                            .tournamentStatus(tournamentStatusStr)
                            .teamName(regDto.getTeamName())
                            .teamLogoUrl(regDto.getTeamLogoUrl())
                            .teamId(regDto.getTeamId())
                            .registrationDate(regDto.getRegistrationDate())
                            .registrationStatus(regDto.getStatus())
                            .registrationFee(regDto.getRegistrationFee())
                            .isRefunded(regDto.getIsRefunded())
                            .adminNotes(regDto.getAdminNotes())
                            .rosterCount(regDto.getRosterCount())
                            .achievement(achievement)
                            .paymentTransaction(regDto.getPaymentTransaction())
                            .refundTransaction(regDto.getRefundTransaction())
                            .build();
                })
                .sorted(Comparator.comparing(TournamentParticipationDTO::getRegistrationDate).reversed())
                .collect(Collectors.toList());
    }

    /**
     * Calculate achievement/ranking for a team in a finished tournament
     */
    private String calculateAchievement(Tournament tournament, TournamentRegistration reg) {
        try {
            // Get all finished matches for this team in this tournament
            List<Match> teamMatches = matchRepository
                    .findByBracketRound_Bracket_Tournament_Id(tournament.getId())
                    .stream()
                    .filter(match -> (match.getTeamA() != null && match.getTeamA().getId().equals(reg.getId()))
                            || (match.getTeamB() != null && match.getTeamB().getId().equals(reg.getId())))
                    .filter(match -> match.getStatus() == com.g96.base.enums.MatchStatus.finished)
                    .collect(Collectors.toList());

            if (teamMatches.isEmpty()) {
                return null;
            }

            // Get minimum round number reached (closest to final - lower is better)
            int minRoundReached = teamMatches.stream()
                    .mapToInt(match -> match.getBracketRound().getRoundNumber())
                    .min()
                    .orElse(Integer.MAX_VALUE);

            // Check if team won THE FINAL (roundNumber = 1)
            boolean isChampion = teamMatches.stream()
                    .anyMatch(match -> match.getBracketRound().getRoundNumber() == 1 &&
                            match.getWinner() != null &&
                            match.getWinner().getId().equals(reg.getId()));

            if (isChampion) {
                return "Vô Địch";
            }

            // Check if they lost at their minimum round
            boolean lostAtMinRound = teamMatches.stream()
                    .filter(match -> match.getBracketRound().getRoundNumber() == minRoundReached)
                    .anyMatch(match -> match.getWinner() != null &&
                            !match.getWinner().getId().equals(reg.getId()));

            if (lostAtMinRound) {
                return getRankByRoundNumber(minRoundReached);
            }

            return null;
        } catch (Exception e) {
            System.err.println("Error calculating achievement: " + e.getMessage());
            return null;
        }
    }

    /**
     * Get rank display name by round number
     * Top 1 = Champion, Top 2 = Runner-up, Top 3-4 = Semi-finalist, Top 5-8 =
     * Quarter-finalist
     */
    private String getRankByRoundNumber(int roundNumber) {
        // roundNumber: 1 = Final, 2 = Semi-final, 3 = Quarter-final, etc.
        switch (roundNumber) {
            case 1:
                return "Á Quân"; // Lost in final
            case 2:
                return "Hạng 3-4"; // Lost in semi-final
            case 3:
                return "Hạng 5-8"; // Lost in quarter-final
            case 4:
                return "Hạng 9-16"; // Lost in round of 16
            default:
                int start = (int) Math.pow(2, roundNumber - 1) + 1;
                int end = (int) Math.pow(2, roundNumber);
                return "Hạng " + start + "-" + end;
        }
    }

    @Override
    public ChampionDTO getTournamentChampion(Long tournamentId) {
        // Find bracket for the tournament
        Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);

        if (bracket == null) {
            return null;
        }

        // Find the final round (roundNumber = 1) and get the match with winner
        Optional<Match> finalMatchOpt = matchRepository.findAll().stream()
                .filter(m -> m.getBracketRound() != null &&
                        m.getBracketRound().getBracket().getId().equals(bracket.getId()) &&
                        m.getBracketRound().getRoundNumber() == 1 &&
                        m.getWinner() != null)
                .findFirst();

        if (finalMatchOpt.isEmpty()) {
            return null;
        }

        Match match = finalMatchOpt.get();
        TournamentRegistration champion = match.getWinner();

        Integer scoreA = match.getScoreTeamA();
        Integer scoreB = match.getScoreTeamB();

        if (scoreA == null)
            scoreA = 0;
        if (scoreB == null)
            scoreB = 0;

        return ChampionDTO.builder()
                .registrationId(champion.getId())
                .teamName(champion.getTeamName())
                .logoUrl(champion.getTeamLogoUrl())
                .matchId(match.getId())
                .scoreA(scoreA)
                .scoreB(scoreB)
                // .scheduledTime(match.getScheduledTime() != null ?
                // match.getScheduledTime().toString() : null)
                .format(match.getFormat() != null ? match.getFormat().name() : null)
                .build();
    }

    /**
     * Clone referees from DTO to new tournament with DISABLED status
     */
    private void cloneReferees(Long newTournamentId, List<CloneRefereeDTO> refereesDTO) {
        try {
            System.out.println("Cloning " + refereesDTO.size() + " referees for tournament " + newTournamentId);

            for (CloneRefereeDTO refereeDTO : refereesDTO) {
                if (refereeDTO.getEmail() != null && !refereeDTO.getEmail().trim().isEmpty()) {
                    System.out.println("Cloning referee: " + refereeDTO.getEmail());
                    // Call new method to clone referee with DISABLED status
                    tournamentRefereeService.cloneRefereeWithDisabledStatus(
                            newTournamentId,
                            refereeDTO.getEmail());
                }
            }

            System.out.println("Finished cloning referees for tournament " + newTournamentId);
        } catch (Exception e) {
            System.err.println("Warning: Error cloning referees: " + e.getMessage());
            e.printStackTrace();
            // Don't fail the whole clone operation if referee cloning fails
        }
    }

    @Override
    public List<TournamentWithSoloPlayersDTO> getTournamentsWithMostSoloPlayers(int limit) {
        // Get all open tournaments
        List<Tournament> openTournaments = tournamentRepository
                .findByStatusOrderByRegistrationOpenDateDesc(TournamentStatus.REGISTRATION_OPEN);

        // Count solo players for each and create DTOs
        List<TournamentWithSoloPlayersDTO> result = openTournaments.stream()
                .map(tournament -> {
                    // Count solo players using existing repository method
                    List<com.g96.base.model.TournamentWaitingList> soloPlayers = tournamentWaitingListRepository
                            .findAvailablePlayersForTournament(
                                    tournament.getId(), null, null);

                    return TournamentWithSoloPlayersDTO.builder()
                            .id(tournament.getId())
                            .title(tournament.getTitle())
                            .bannerUrl(tournament.getBannerUrl())
                            .soloPlayerCount((long) soloPlayers.size())
                            .registrationCloseDate(tournament.getRegistrationCloseDate())
                            .competitionLocation(tournament.getCompetitionLocation())
                            .build();
                })
                .sorted((a, b) -> b.getSoloPlayerCount().compareTo(a.getSoloPlayerCount()))
                .limit(limit)
                .collect(Collectors.toList());

        return result;
    }

    @Override
    public List<com.g96.base.dto.TournamentRecommendationDTO> getRecommendedTournaments(Long teamId, int limit) {
        // Get team and check member count
        com.g96.base.model.Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("Team not found"));

        int activeMemberCount = (int) teamMemberRepository.findAllByTeamAndStatus(
                team, TeamMemberStatus.ACTIVE).size();

        // Get all open tournaments
        List<Tournament> openTournaments = tournamentRepository
                .findByStatusOrderByRegistrationOpenDateDesc(TournamentStatus.REGISTRATION_OPEN);

        List<com.g96.base.dto.TournamentRecommendationDTO> recommendations;

        if (activeMemberCount >= 5) {
            // Complete team - randomly pick ONE sorting strategy
            int strategy = new java.util.Random().nextInt(3); // 0=Prize, 1=Deadline, 2=Participants

            recommendations = openTournaments.stream()
                    .map(tournament -> {
                        // Calculate total prize
                        List<com.g96.base.model.TournamentPrize> prizes = tournamentPrizeRepository
                                .findByTournamentId(tournament.getId());
                        long totalPrize = prizes.stream()
                                .mapToLong(p -> p.getAmount() != null ? p.getAmount() : 0L)
                                .sum();

                        // Count registered teams
                        int registeredCount = (int) tournamentRegistrationRepository
                                .countByTournamentAndStatus(tournament,
                                        TournamentRegistration.RegistrationStatus.CONFIRMED);

                        return com.g96.base.dto.TournamentRecommendationDTO.builder()
                                .id(tournament.getId())
                                .tournamentId(tournament.getId())
                                .title(tournament.getTitle())
                                .bannerUrl(tournament.getBannerUrl())
                                .status(tournament.getStatus().toString())
                                .registrationCloseDate(tournament.getRegistrationCloseDate())
                                .competitionLocation(tournament.getCompetitionLocation())
                                .totalPrize(String.format("%,d VNĐ", totalPrize))
                                .registeredTeams(registeredCount)
                                .maxTeams(tournament.getNumberOfTeam())
                                .numberOfTeam(tournament.getNumberOfTeam())
                                .soloPlayerCount(null)
                                .build();
                    })
                    // Filter out full tournaments
                    .filter(dto -> dto.getRegisteredTeams() < dto.getMaxTeams())
                    // Apply random strategy
                    .sorted((a, b) -> {
                        if (strategy == 0) {
                            // Strategy 1: Sort by Prize DESC (highest first)
                            long prizeA = parsePrize(a.getTotalPrize());
                            long prizeB = parsePrize(b.getTotalPrize());
                            return Long.compare(prizeB, prizeA);
                        } else if (strategy == 1) {
                            // Strategy 2: Sort by Deadline ASC (closest first)
                            LocalDateTime dateA = a.getRegistrationCloseDate();
                            LocalDateTime dateB = b.getRegistrationCloseDate();
                            if (dateA == null && dateB == null)
                                return 0;
                            if (dateA == null)
                                return 1; // Null is last
                            if (dateB == null)
                                return -1;
                            return dateA.compareTo(dateB);
                        } else {
                            // Strategy 3: Sort by Participants DESC (most first)
                            return Integer.compare(b.getRegisteredTeams(), a.getRegisteredTeams());
                        }
                    })
                    .limit(limit)
                    .collect(Collectors.toList());
        } else {
            // Incomplete team - sort by solo player count
            recommendations = openTournaments.stream()
                    .map(tournament -> {
                        // Count solo players
                        List<com.g96.base.model.TournamentWaitingList> soloPlayers = tournamentWaitingListRepository
                                .findAvailablePlayersForTournament(
                                        tournament.getId(), null, null);

                        // Count registered teams for filtering
                        int registeredCount = (int) tournamentRegistrationRepository
                                .countByTournamentAndStatus(tournament,
                                        TournamentRegistration.RegistrationStatus.CONFIRMED);

                        return com.g96.base.dto.TournamentRecommendationDTO.builder()
                                .id(tournament.getId())
                                .tournamentId(tournament.getId())
                                .title(tournament.getTitle())
                                .bannerUrl(tournament.getBannerUrl())
                                .status(tournament.getStatus().toString())
                                .registrationCloseDate(tournament.getRegistrationCloseDate())
                                .competitionLocation(tournament.getCompetitionLocation())
                                .totalPrize(null)
                                .registeredTeams(registeredCount)
                                .maxTeams(tournament.getNumberOfTeam())
                                .numberOfTeam(tournament.getNumberOfTeam())
                                .soloPlayerCount((long) soloPlayers.size())
                                .build();
                    })
                    // Filter out full tournaments
                    .filter(dto -> dto.getRegisteredTeams() < dto.getMaxTeams())
                    // Sort by solo player count DESC (more is better)
                    .sorted((a, b) -> b.getSoloPlayerCount().compareTo(a.getSoloPlayerCount()))
                    .limit(limit)
                    .collect(Collectors.toList());
        }

        return recommendations;
    }

    private long parsePrize(String prizeString) {
        if (prizeString == null)
            return 0;
        return Long.parseLong(prizeString.replaceAll("[^0-9]", ""));
    }
}
