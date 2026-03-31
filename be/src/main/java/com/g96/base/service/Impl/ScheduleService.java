package com.g96.base.service.Impl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.config.ScheduleDefaultConfig;
import com.g96.base.dto.schedule.ScheduleMatchDTO;
import com.g96.base.dto.schedule.ScheduleRuleConfigDTO;
import com.g96.base.dto.schedule.ScheduleVersionDetailDTO;
import com.g96.base.dto.schedule.ScheduleVersionListItemDTO;
import com.g96.base.exception.NotFoundException;
import com.g96.base.enums.AutoPublishStatus;
import com.g96.base.enums.BracketStatus;
import com.g96.base.enums.ScheduleStatus;
import com.g96.base.model.BlackHour;
import com.g96.base.model.Bracket;
import com.g96.base.model.BracketVersion;
import com.g96.base.model.Match;
import com.g96.base.model.MatchSchedule;
import com.g96.base.model.ScheduleRule;
import com.g96.base.model.ScheduleVersion;
import com.g96.base.model.Tournament;
import com.g96.base.model.Venue;
import com.g96.base.model.WeightConfig;
import com.g96.base.repository.BracketRepository;
import com.g96.base.repository.BracketVersionRepository;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.MatchScheduleRepository;
import com.g96.base.repository.ScheduleRuleRepository;
import com.g96.base.repository.ScheduleVersionRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.VenueRepository;
import com.g96.base.service.IBracketWebSocketService;
import com.g96.base.service.IGenerateScheduleService;
import com.g96.base.service.INotificationService;
import com.g96.base.service.IScheduleService;
import com.g96.base.service.IUserService;
import com.g96.base.model.TournamentRoster;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.util.validation.ScheduleValidator;

@Service
public class ScheduleService implements IScheduleService {
    private final ScheduleVersionRepository scheduleVersionRepository;
    private final ScheduleRuleRepository scheduleRuleRepository;
    private final MatchScheduleRepository matchScheduleRepository;
    private final MatchRepository matchRepository;
    private final VenueRepository venueRepository;
    private final IGenerateScheduleService generateScheduleService;
    private final TournamentRepository tournamentRepository;
    private final BracketRepository bracketRepository;
    private final BracketVersionRepository bracketVersionRepository;
    private final ScheduleValidator scheduleValidator;
    private final IBracketWebSocketService bracketWebSocketService;
    private final IUserService userService;
    private final ScheduleDefaultConfig scheduleDefaultConfig;
    private final TournamentRosterRepository tournamentRosterRepository;
    private final INotificationService notificationService;

    public ScheduleService(ScheduleVersionRepository scheduleVersionRepository,
            ScheduleRuleRepository scheduleRuleRepository,
            MatchScheduleRepository matchScheduleRepository,
            MatchRepository matchRepository,
            VenueRepository venueRepository,
            IGenerateScheduleService generateScheduleService,
            TournamentRepository tournamentRepository,
            BracketRepository bracketRepository,
            BracketVersionRepository bracketVersionRepository,
            ScheduleValidator scheduleValidator,
            IBracketWebSocketService bracketWebSocketService,
            IUserService userService,
            ScheduleDefaultConfig scheduleDefaultConfig,
            TournamentRosterRepository tournamentRosterRepository,
            INotificationService notificationService) {
        this.scheduleVersionRepository = scheduleVersionRepository;
        this.scheduleRuleRepository = scheduleRuleRepository;
        this.matchScheduleRepository = matchScheduleRepository;
        this.matchRepository = matchRepository;
        this.venueRepository = venueRepository;
        this.generateScheduleService = generateScheduleService;
        this.tournamentRepository = tournamentRepository;
        this.bracketRepository = bracketRepository;
        this.bracketVersionRepository = bracketVersionRepository;
        this.scheduleValidator = scheduleValidator;
        this.bracketWebSocketService = bracketWebSocketService;
        this.userService = userService;
        this.scheduleDefaultConfig = scheduleDefaultConfig;
        this.tournamentRosterRepository = tournamentRosterRepository;
        this.notificationService = notificationService;
    }

    @Override
    public List<ScheduleVersionListItemDTO> getScheduleVersions(Long tournamentId, Long bracketId) {
        List<ScheduleVersion> scheduleVersions = scheduleVersionRepository.findByBracket_Id(bracketId);

        Bracket bracket = bracketRepository.findById(bracketId)
                .orElseThrow(() -> new NotFoundException("Bracket not found with ID: " + bracketId));
        Long currentScheduleVersionId = bracket.getScheduleVersionId();

        List<ScheduleVersionListItemDTO> scheduleVersionListItems = new ArrayList<>();
        for (ScheduleVersion scheduleVersion : scheduleVersions) {
            boolean isOfficial = currentScheduleVersionId != null
                    && scheduleVersion.getId() != null
                    && scheduleVersion.getId().equals(currentScheduleVersionId);
            scheduleVersionListItems.add(ScheduleVersionListItemDTO.builder()
                    .id(scheduleVersion.getId())
                    .version(scheduleVersion.getName())
                    .bracketId(bracketId)
                    .isOfficial(isOfficial)
                    .build());
        }
        return scheduleVersionListItems;
    }

    @Override
    @Transactional(readOnly = true)
    public ScheduleVersionDetailDTO getScheduleVersionDetail(Long tournamentId, Long scheduleVersionId) {
        // Sử dụng query với JOIN FETCH để load scheduleRule cùng lúc
        ScheduleVersion scheduleVersion = scheduleVersionRepository.findByIdWithScheduleRule(scheduleVersionId)
                .orElseThrow(() -> new NotFoundException(
                        "Schedule version not found with ID: " + scheduleVersionId));

        ScheduleRule scheduleRule = scheduleVersion.getScheduleRule();
        if (scheduleRule == null) {
            throw new NotFoundException("Schedule rule not found for schedule version: " + scheduleVersionId);
        }

        // Trigger lazy load các collections của ScheduleRule trong transaction
        if (scheduleRule.getBlackHours() != null) {
            scheduleRule.getBlackHours().size();
        }

        // Trigger lazy load matchSchedules
        if (scheduleVersion.getMatchSchedules() != null) {
            scheduleVersion.getMatchSchedules().size();
        }

        // Build ScheduleRuleConfigDTO với tất cả các trường
        ScheduleRuleConfigDTO ruleConfig = ScheduleRuleConfigDTO.builder()
                .id(scheduleRule.getId())
                .name(scheduleRule.getName())
                .startDate(scheduleRule.getStartDate())
                .endDate(scheduleRule.getEndDate())
                .blackDays(scheduleRule.getBlackDays())
                .workStart(scheduleRule.getWorkStart())
                .workEnd(scheduleRule.getWorkEnd())
                .blackHours(scheduleRule.getBlackHours())
                .venueIds(scheduleRule.getVenueIds())
                .matchDuration(scheduleRule.getMatchDuration() != null ? scheduleRule.getMatchDuration() : 0)
                .maxMatchesPerTeamPerDay(
                        scheduleRule.getMaxMatchesPerTeamPerDay() != null ? scheduleRule.getMaxMatchesPerTeamPerDay()
                                : 0)
                .minRestBetweenRounds(
                        scheduleRule.getMinRestBetweenRounds() != null ? scheduleRule.getMinRestBetweenRounds() : 0)
                .weights(ensureWeightConfig(scheduleRule.getWeights()))
                .build();

        // Convert matchSchedules sang ScheduleMatchDTO
        List<ScheduleMatchDTO> schedules = new ArrayList<>();
        if (scheduleVersion.getMatchSchedules() != null) {
            schedules = scheduleVersion.getMatchSchedules().stream()
                    .map(this::convertToScheduleMatchDTO)
                    .collect(Collectors.toList());
        }

        return ScheduleVersionDetailDTO.builder()
                .name(scheduleVersion.getName())
                .rule(ruleConfig)
                .schedules(schedules)
                .build();
    }

    private ScheduleMatchDTO convertToScheduleMatchDTO(MatchSchedule matchSchedule) {
        return ScheduleMatchDTO.builder()
                .matchId(matchSchedule.getMatch() != null ? matchSchedule.getMatch().getId() : null)
                .date(matchSchedule.getMatchDate())
                .time(matchSchedule.getStartTime())
                .location(matchSchedule.getLocation())
                .build();
    }

    private WeightConfig ensureWeightConfig(WeightConfig weights) {
        if (weights == null) {
            return new WeightConfig(0, 0, 0);
        }
        // Đảm bảo tất cả các field không null, nếu null thì set về 0
        return new WeightConfig(
                weights.getPreferEarlier() != null ? weights.getPreferEarlier() : 0,
                weights.getPreferBalancedVenueUsage() != null ? weights.getPreferBalancedVenueUsage() : 0,
                weights.getPreferFairRest() != null ? weights.getPreferFairRest() : 0);
    }

    @Override
    @Transactional
    public ScheduleVersionDetailDTO updateScheduleVersion(Long tournamentId, Long scheduleVersionId,
            ScheduleVersionDetailDTO scheduleVersionDetail) {
        // Lấy ScheduleVersion với ScheduleRule được load cùng lúc
        ScheduleVersion scheduleVersion = scheduleVersionRepository.findByIdWithScheduleRule(scheduleVersionId)
                .orElseThrow(() -> new NotFoundException(
                        "Schedule version not found with ID: " + scheduleVersionId));

        // Lấy ScheduleRule
        ScheduleRule scheduleRule = scheduleVersion.getScheduleRule();
        if (scheduleRule == null) {
            throw new NotFoundException("Schedule rule not found for schedule version: " + scheduleVersionId);
        }

        // Trigger lazy load các collections của ScheduleRule trong transaction
        if (scheduleRule.getBlackHours() != null) {
            scheduleRule.getBlackHours().size();
        }

        // Trigger lazy load matchSchedules
        if (scheduleVersion.getMatchSchedules() != null) {
            scheduleVersion.getMatchSchedules().size();
        }

        // Cập nhật ScheduleRule từ ScheduleRuleConfigDTO
        if (scheduleVersionDetail.getRule() != null) {
            updateScheduleRule(scheduleRule, scheduleVersionDetail.getRule());
            scheduleRule = scheduleRuleRepository.save(scheduleRule);
            // Flush để đảm bảo orphan entities được xóa trước khi tiếp tục
            scheduleRuleRepository.flush();
        }

        // Cập nhật MatchSchedules từ List<ScheduleMatchDTO>
        if (scheduleVersionDetail.getSchedules() != null) {
            updateMatchSchedules(scheduleVersion, scheduleRule, scheduleVersionDetail.getSchedules());
        }

        // Cập nhật name
        scheduleVersion.setName(scheduleVersionDetail.getName());

        scheduleVersion = scheduleVersionRepository.save(scheduleVersion);

        // Trả về ScheduleVersionDetailDTO đã được cập nhật
        return getScheduleVersionDetail(tournamentId, scheduleVersionId);
    }

    private void updateScheduleRule(ScheduleRule scheduleRule, ScheduleRuleConfigDTO ruleConfig) {
        // Cập nhật các trường cơ bản
        if (ruleConfig.getName() != null) {
            scheduleRule.setName(ruleConfig.getName());
        }
        if (ruleConfig.getStartDate() != null) {
            scheduleRule.setStartDate(ruleConfig.getStartDate());
        }
        if (ruleConfig.getEndDate() != null) {
            scheduleRule.setEndDate(ruleConfig.getEndDate());
        }
        if (ruleConfig.getBlackDays() != null) {
            scheduleRule.setBlackDays(ruleConfig.getBlackDays());
        }
        if (ruleConfig.getWorkStart() != null) {
            scheduleRule.setWorkStart(ruleConfig.getWorkStart());
        }
        if (ruleConfig.getWorkEnd() != null) {
            scheduleRule.setWorkEnd(ruleConfig.getWorkEnd());
        }
        if (ruleConfig.getMatchDuration() > 0) {
            scheduleRule.setMatchDuration(ruleConfig.getMatchDuration());
        }
        if (ruleConfig.getMaxMatchesPerTeamPerDay() > 0) {
            scheduleRule.setMaxMatchesPerTeamPerDay(ruleConfig.getMaxMatchesPerTeamPerDay());
        }
        if (ruleConfig.getMinRestBetweenRounds() > 0) {
            scheduleRule.setMinRestBetweenRounds(ruleConfig.getMinRestBetweenRounds());
        }
        if (ruleConfig.getWeights() != null) {
            scheduleRule.setWeights(ruleConfig.getWeights());
        }

        // Cập nhật các collections
        // Xử lý blackHours
        if (ruleConfig.getBlackHours() != null) {
            // Clear collection cũ nếu có
            if (scheduleRule.getBlackHours() != null) {
                scheduleRule.getBlackHours().clear();
            }
            // Tạo entities mới từ DTO
            List<BlackHour> newBlackHours = ruleConfig.getBlackHours().stream()
                    .map(bh -> BlackHour.builder()
                            .start(bh.getStart())
                            .end(bh.getEnd())
                            .scheduleRule(scheduleRule)
                            .build())
                    .collect(Collectors.toList());
            scheduleRule.setBlackHours(newBlackHours);
        }

        // Xử lý venueIds - validate và chỉ lưu các venueIds hợp lệ
        if (ruleConfig.getVenueIds() != null) {
            // Loại bỏ null và duplicate
            List<Long> validVenueIds = ruleConfig.getVenueIds().stream()
                    .filter(id -> id != null)
                    .distinct()
                    .collect(Collectors.toList());

            // Kiểm tra tất cả venueIds có tồn tại trong database không
            List<Long> finalVenueIds;
            if (!validVenueIds.isEmpty()) {
                List<Venue> existingVenues = venueRepository.findAllByIdIn(validVenueIds);
                List<Long> existingVenueIds = existingVenues.stream()
                        .map(Venue::getId)
                        .collect(Collectors.toList());

                // Chỉ lưu các venueIds tồn tại
                finalVenueIds = validVenueIds.stream()
                        .filter(existingVenueIds::contains)
                        .collect(Collectors.toList());
            } else {
                // Nếu không có venueIds hợp lệ, set thành empty list
                finalVenueIds = new ArrayList<>();
            }

            // Tạo list mới để JPA nhận ra sự thay đổi (quan trọng cho ElementCollection)
            scheduleRule.setVenueIds(new ArrayList<>(finalVenueIds));
        }
    }

    private void updateMatchSchedules(ScheduleVersion scheduleVersion, ScheduleRule scheduleRule,
            List<ScheduleMatchDTO> scheduleMatchDTOs) {
        // Lấy tất cả match schedules hiện tại của schedule version
        List<MatchSchedule> existingSchedules = scheduleVersion.getMatchSchedules();
        Map<Long, MatchSchedule> scheduleMap = existingSchedules != null
                ? existingSchedules.stream()
                        .filter(ms -> ms.getMatch() != null && ms.getMatch().getId() != null)
                        .collect(Collectors.toMap(ms -> ms.getMatch().getId(), ms -> ms))
                : new HashMap<>();

        // Cập nhật hoặc tạo mới match schedules
        for (ScheduleMatchDTO scheduleMatchDTO : scheduleMatchDTOs) {
            if (scheduleMatchDTO.getMatchId() == null) {
                continue; // Bỏ qua nếu không có matchId
            }

            MatchSchedule matchSchedule = scheduleMap.get(scheduleMatchDTO.getMatchId());

            if (matchSchedule == null) {
                // Tạo mới MatchSchedule
                Match match = matchRepository.findById(scheduleMatchDTO.getMatchId())
                        .orElseThrow(() -> new NotFoundException(
                                "Match not found with ID: " + scheduleMatchDTO.getMatchId()));

                matchSchedule = MatchSchedule.builder()
                        .match(match)
                        .scheduleVersion(scheduleVersion)
                        .location(scheduleMatchDTO.getLocation())
                        .build();
            }

            // Cập nhật thông tin
            matchSchedule.setMatchDate(scheduleMatchDTO.getDate());
            matchSchedule.setStartTime(scheduleMatchDTO.getTime());
            matchSchedule.setLocation(scheduleMatchDTO.getLocation());

            // Tính endTime dựa trên startTime và matchDuration
            if (matchSchedule.getStartTime() != null && scheduleRule.getMatchDuration() != null) {
                matchSchedule.setEndTime(matchSchedule.getStartTime()
                        .plusMinutes(scheduleRule.getMatchDuration()));
            }

            // Lưu match schedule
            matchScheduleRepository.save(matchSchedule);
        }
    }

    @Override
    public ScheduleVersionDetailDTO previewScheduleWithConfig(Long tournamentId, Long bracketId,
            ScheduleRuleConfigDTO ruleConfig) {
        if (ruleConfig == null) {
            throw new IllegalArgumentException("Schedule rule config is required");
        }
        return generateScheduleService.generatePreview(tournamentId, bracketId, ruleConfig);
    }

    @Override
    @Transactional
    public void publishSchedule(Long tournamentId, Long scheduleVersionId) {
        ScheduleVersion scheduleVersion = scheduleVersionRepository.findById(scheduleVersionId)
                .orElseThrow(() -> new NotFoundException(
                        "Schedule version not found with ID: " + scheduleVersionId));

        Bracket bracket = scheduleVersion.getBracket();
        if (bracket == null || bracket.getTournament() == null
                || !bracket.getTournament().getId().equals(tournamentId)) {
            throw new IllegalArgumentException("Schedule version does not belong to the specified tournament");
        }

        if (scheduleVersion.getMatchSchedules() != null) {
            scheduleVersion.getMatchSchedules().size();
        }

        validateSchedulePublish(bracket, scheduleVersion);

        LocalDateTime now = LocalDateTime.now();

        if (!scheduleVersionId.equals(bracket.getScheduleVersionId())) {
            bracket.setScheduleVersionId(scheduleVersionId);
        }
        bracket.setIsSchedulePublished(true);
        bracket.setScheduleAutoPublishAt(null);
        bracket.setScheduleAutoPublishStatus(AutoPublishStatus.SUCCESS);
        bracket.setScheduleAutoPublishMessage(null);
        bracket.setLastScheduleAutoPublishAttemptAt(now);
        bracket.setStatus(BracketStatus.LOCKED);
        bracket.setUpdatedAt(now);

        if (bracket.getIsBracketPublished() == null || !bracket.getIsBracketPublished()) {
            publishBracketForSchedule(bracket, now);
            bracket.setIsSchedulePublished(true);
        }

        bracketRepository.save(bracket);

        // Broadcast schedule published event (manual)
        try {
            com.g96.base.model.User currentUser = userService.getAuthenticatedUser();
            bracketWebSocketService.broadcastSchedulePublished(tournamentId, bracket, scheduleVersionId, currentUser);
            bracketWebSocketService.broadcastBracketMetadataUpdated(tournamentId, bracket);
        } catch (Exception e) {
            // User context not available, skip event
        }

        // Send notifications to registered tournament members
        try {
            sendSchedulePublishedNotifications(tournamentId, bracket.getTournament());
        } catch (Exception e) {
            // Log error but don't fail the publish operation
            System.err.println("Failed to send schedule published notifications: " + e.getMessage());
            e.printStackTrace();
        }
    }

    @Override
    @Transactional
    public void setCurrentScheduleVersion(Long tournamentId, Long scheduleVersionId) {
        ScheduleVersion scheduleVersion = scheduleVersionRepository.findById(scheduleVersionId)
                .orElseThrow(() -> new NotFoundException(
                        "Schedule version not found with ID: " + scheduleVersionId));

        Bracket bracket = scheduleVersion.getBracket();
        if (bracket == null || bracket.getTournament() == null
                || !bracket.getTournament().getId().equals(tournamentId)) {
            throw new IllegalArgumentException("Schedule version does not belong to the specified tournament");
        }

        // Set as current version (only set scheduleVersionId, no publish)
        bracket.setScheduleVersionId(scheduleVersionId);
        bracket.setUpdatedAt(LocalDateTime.now());
        bracketRepository.save(bracket);
    }

    @Override
    @Transactional
    public ScheduleVersionDetailDTO createScheduleVersion(Long tournamentId, Long bracketId,
            ScheduleVersionDetailDTO scheduleVersionDetail) {
        if (scheduleVersionDetail == null) {
            throw new IllegalArgumentException("Schedule version payload is required");
        }

        Bracket bracket = bracketRepository.findById(bracketId)
                .orElseThrow(() -> new NotFoundException("Bracket not found with ID: " + bracketId));
        if (bracket.getTournament() == null || !bracket.getTournament().getId().equals(tournamentId)) {
            throw new IllegalArgumentException("Bracket does not belong to the specified tournament");
        }

        boolean hasRule = scheduleVersionDetail.getRule() != null;
        boolean hasSchedules = scheduleVersionDetail.getSchedules() != null
                && !scheduleVersionDetail.getSchedules().isEmpty();

        if (!hasRule && !hasSchedules) {
            ScheduleVersion scheduleVersion = createDefaultScheduleVersion(bracket, scheduleVersionDetail.getName());
            // Không set scheduleVersionId vào bracket khi create
            // scheduleVersionId chỉ được set khi publish
            return getScheduleVersionDetail(tournamentId, scheduleVersion.getId());
        }

        if (scheduleVersionDetail.getRule() == null) {
            throw new IllegalArgumentException("Schedule rule config is required to clone a schedule version");
        }

        ScheduleRule scheduleRule = createScheduleRuleFromConfig(scheduleVersionDetail.getRule(),
                scheduleVersionDetail.getName());
        scheduleRule = scheduleRuleRepository.save(scheduleRule);
        scheduleRuleRepository.flush();

        String versionName = resolveVersionName(scheduleVersionDetail.getName());
        ScheduleVersion scheduleVersion = persistScheduleVersion(bracket, versionName, scheduleRule);

        saveClonedMatchSchedules(scheduleVersion, scheduleRule, scheduleVersionDetail.getSchedules());

        // Không set scheduleVersionId vào bracket khi create
        // scheduleVersionId chỉ được set khi publish

        return getScheduleVersionDetail(tournamentId, scheduleVersion.getId());
    }

    @Override
    @Transactional
    public ScheduleVersion createDefaultScheduleVersion(Bracket bracket, String name) {
        if (bracket == null) {
            throw new IllegalArgumentException("Bracket is required to create schedule version");
        }

        Long tournamentId = bracket.getTournament() != null ? bracket.getTournament().getId() : null;
        if (tournamentId == null) {
            throw new IllegalArgumentException("Bracket must be associated with a tournament");
        }

        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found with ID: " + tournamentId));

        // Lấy tên từ parameter hoặc từ config
        String versionName = (name == null || name.isBlank())
                ? scheduleDefaultConfig.getName()
                : name;

        // Tính toán ngày bắt đầu và kết thúc
        LocalDate startDate = LocalDate.now(); // Ngày bắt đầu là ngày hôm nay
        LocalDate endDate = tournament.getEndDate(); // Ngày kết thúc lấy từ tournament

        WeightConfig weightConfig = new WeightConfig();

        // Sử dụng các giá trị từ config
        ScheduleRule scheduleRule = ScheduleRule.builder()
                .name(versionName)
                .startDate(startDate)
                .endDate(endDate)
                .workStart(scheduleDefaultConfig.getWorkStartTime())
                .workEnd(scheduleDefaultConfig.getWorkEndTime())
                .matchDuration(scheduleDefaultConfig.getMatchDuration())
                .maxMatchesPerTeamPerDay(scheduleDefaultConfig.getMaxMatchesPerTeamPerDay())
                .minRestBetweenRounds(scheduleDefaultConfig.getMinRestBetweenRounds())
                .weights(weightConfig)
                .build();

        scheduleRule = scheduleRuleRepository.save(scheduleRule);
        scheduleRuleRepository.flush();

        ScheduleVersion scheduleVersion = persistScheduleVersion(bracket, versionName, scheduleRule);

        createMatchSchedulesForVersion(scheduleVersion, bracket);

        return scheduleVersion;
    }

    private ScheduleRule createScheduleRuleFromConfig(ScheduleRuleConfigDTO ruleConfig, String fallbackName) {
        if (ruleConfig == null) {
            throw new IllegalArgumentException("Schedule rule config is required");
        }

        ScheduleRule scheduleRule = new ScheduleRule();
        updateScheduleRule(scheduleRule, ruleConfig);
        if (scheduleRule.getName() == null || scheduleRule.getName().isBlank()) {
            scheduleRule.setName(resolveVersionName(fallbackName));
        }
        if (scheduleRule.getWeights() == null) {
            scheduleRule.setWeights(new WeightConfig(0, 0, 0));
        }
        return scheduleRule;
    }

    private String resolveVersionName(String requestedName) {
        return (requestedName == null || requestedName.isBlank())
                ? scheduleDefaultConfig.getName()
                : requestedName;
    }

    private ScheduleVersion persistScheduleVersion(Bracket bracket, String versionName, ScheduleRule scheduleRule) {
        ScheduleVersion latestVersion = scheduleVersionRepository
                .findFirstByBracket_IdOrderByVersionNumberDesc(bracket.getId());
        int newVersionNumber = latestVersion != null ? latestVersion.getVersionNumber() + 1 : 1;

        ScheduleVersion scheduleVersion = ScheduleVersion.builder()
                .bracket(bracket)
                .versionNumber(newVersionNumber)
                .name(versionName)
                .scheduleRule(scheduleRule)
                .build();

        scheduleVersion = scheduleVersionRepository.save(scheduleVersion);
        scheduleVersionRepository.flush();

        scheduleRule.setScheduleVersion(scheduleVersion);
        scheduleRuleRepository.save(scheduleRule);
        scheduleRuleRepository.flush();

        return scheduleVersion;
    }

    private void saveClonedMatchSchedules(ScheduleVersion scheduleVersion, ScheduleRule scheduleRule,
            List<ScheduleMatchDTO> scheduleMatchDTOs) {
        if (scheduleMatchDTOs == null || scheduleMatchDTOs.isEmpty()) {
            return;
        }

        List<MatchSchedule> matchSchedules = new ArrayList<>();
        for (ScheduleMatchDTO dto : scheduleMatchDTOs) {
            if (dto.getMatchId() == null) {
                continue;
            }

            Match match = matchRepository.findById(dto.getMatchId())
                    .orElseThrow(() -> new NotFoundException("Match not found with ID: " + dto.getMatchId()));

            MatchSchedule matchSchedule = MatchSchedule.builder()
                    .match(match)
                    .scheduleVersion(scheduleVersion)
                    .matchDate(dto.getDate())
                    .startTime(dto.getTime())
                    .location(dto.getLocation())
                    .status(ScheduleStatus.PLANNED)
                    .build();

            if (dto.getTime() != null && scheduleRule.getMatchDuration() != null) {
                matchSchedule.setEndTime(dto.getTime().plusMinutes(scheduleRule.getMatchDuration()));
            }

            matchSchedules.add(matchSchedule);
        }

        if (!matchSchedules.isEmpty()) {
            matchScheduleRepository.saveAll(matchSchedules);
        }
    }

    private void createMatchSchedulesForVersion(ScheduleVersion scheduleVersion, Bracket bracket) {
        Long bracketVersionId = bracket.getBracketVersionId();
        if (bracketVersionId == null) {
            return;
        }

        BracketVersion currentBracketVersion = bracketVersionRepository.findById(bracketVersionId)
                .orElse(null);

        if (currentBracketVersion == null) {
            return;
        }

        List<Match> matches = matchRepository
                .findByBracketRound_BracketVersion_Id(currentBracketVersion.getId());

        if (matches == null || matches.isEmpty()) {
            return;
        }

        List<MatchSchedule> matchSchedules = new ArrayList<>();
        for (Match match : matches) {
            if (match.isBye() || match.isPlaceholder()) {
                continue;
            }

            MatchSchedule matchSchedule = MatchSchedule.builder()
                    .match(match)
                    .scheduleVersion(scheduleVersion)
                    .status(ScheduleStatus.PLANNED)
                    .build();

            matchSchedules.add(matchSchedule);
        }

        if (!matchSchedules.isEmpty()) {
            matchScheduleRepository.saveAll(matchSchedules);
        }
    }

    private void validateSchedulePublish(Bracket bracket, ScheduleVersion scheduleVersion) {
        if (scheduleVersion == null) {
            throw new IllegalStateException("Schedule version is required for publish");
        }

        if (!scheduleVersion.getBracket().getId().equals(bracket.getId())) {
            throw new IllegalArgumentException("Schedule version does not belong to the specified bracket");
        }

        if (!Boolean.TRUE.equals(bracket.getIsBracketPublished()) && bracket.getBracketVersionId() == null) {
            throw new IllegalStateException("Bracket must be published or have a target version selected");
        }

        if (scheduleVersion.getMatchSchedules() == null || scheduleVersion.getMatchSchedules().isEmpty()) {
            throw new IllegalStateException("Schedule version must contain match schedules before publishing");
        }

        // Validate cấu trúc schedule (missing fields, thứ tự thời gian)
        scheduleValidator.validateScheduleStructure(scheduleVersion);
    }

    private void publishBracketForSchedule(Bracket bracket, LocalDateTime now) {
        Long bracketVersionId = bracket.getBracketVersionId();
        if (bracketVersionId == null) {
            throw new IllegalStateException("Cannot publish schedule: bracket version ID is not set in bracket.");
        }

        BracketVersion bracketVersion = bracketVersionRepository.findById(bracketVersionId)
                .orElseThrow(() -> new NotFoundException(
                        "Bracket version not found with ID: " + bracketVersionId));

        if (!bracketVersion.getBracket().getId().equals(bracket.getId())) {
            throw new IllegalArgumentException("Bracket version does not belong to the specified bracket");
        }

        if (bracket.getStatus() == null || bracket.getStatus() == BracketStatus.DRAFT) {
            bracket.setStatus(BracketStatus.EDITING_SCHEDULE);
        }

        bracket.setIsBracketPublished(true);
        bracket.setBracketAutoPublishAt(null);
        bracket.setBracketAutoPublishStatus(AutoPublishStatus.SUCCESS);
        bracket.setBracketAutoPublishMessage(null);
        bracket.setLastBracketAutoPublishAttemptAt(now);
        bracket.setUpdatedAt(now);
    }

    /**
     * Send notifications to all registered tournament members when schedule is
     * published
     */
    private void sendSchedulePublishedNotifications(Long tournamentId, Tournament tournament) {
        Tournament tournamentToUse = tournament;
        if (tournamentToUse == null) {
            tournamentToUse = tournamentRepository.findById(tournamentId).orElse(null);
        }
        if (tournamentToUse == null) {
            return;
        }

        String tournamentName = tournamentToUse.getTitle();
        String tournamentUrl = "/tournaments/" + tournamentId;

        // Get all rosters for confirmed registrations
        List<TournamentRoster> rosters = tournamentRosterRepository.findByTournamentId(tournamentId);

        System.out.println("Sending schedule published notifications to " + rosters.size() + " tournament members");

        for (TournamentRoster roster : rosters) {
            try {
                Long userId = roster.getUser().getId();
                String teamName = roster.getTournamentRegistration().getTeamName() != null
                        ? roster.getTournamentRegistration().getTeamName()
                        : (roster.getTournamentRegistration().getTeam() != null
                                ? roster.getTournamentRegistration().getTeam().getName()
                                : "Đội của bạn");

                Map<String, Object> vars = new HashMap<>();
                vars.put("tournamentName", tournamentName);
                vars.put("teamName", teamName);
                vars.put("memberName", roster.getUser().getUsername());

                Map<String, Object> notificationData = new HashMap<>();
                notificationData.put("tournamentId", tournamentId);
                notificationData.put("registrationId", roster.getTournamentRegistration().getId());

                notificationService.send(
                        userId,
                        "SCHEDULE_PUBLISHED",
                        vars,
                        notificationData,
                        tournamentUrl,
                        false);

                System.out.println("Schedule published notification sent to userId: " + userId);
            } catch (Exception e) {
                System.err.println("Failed to send schedule published notification to userId: "
                        + roster.getUser().getId() + " - " + e.getMessage());
            }
        }
    }

}
