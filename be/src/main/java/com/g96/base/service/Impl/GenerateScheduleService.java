package com.g96.base.service.Impl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.g96.base.dto.schedule.ScheduleMatchDTO;
import com.g96.base.dto.schedule.ScheduleRuleConfigDTO;
import com.g96.base.dto.schedule.ScheduleVersionDetailDTO;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.BlackHour;
import com.g96.base.model.Bracket;
import com.g96.base.model.BracketVersion;
import com.g96.base.model.Match;
import com.g96.base.model.MatchRelation;
import com.g96.base.model.Venue;
import com.g96.base.model.WeightConfig;
import com.g96.base.repository.BracketRepository;
import com.g96.base.repository.BracketVersionRepository;
import com.g96.base.repository.MatchRelationRepository;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.VenueRepository;
import com.g96.base.service.IGenerateScheduleService;

/**
 * Service sinh lịch thi đấu tự động cho giải đấu
 * 
 * Thuật toán: Forward Scheduling với Multi-run Optimization
 * - Sử dụng forward scheduling để xếp lịch từ vòng đầu đến vòng cuối
 * - Chạy nhiều lần với thứ tự khác nhau để tìm lịch tốt nhất
 * - Áp dụng hard constraints (bắt buộc) và soft constraints (ưu tiên)
 * 
 * Hard Constraints:
 * - Venue không vượt quá số trận tối đa cùng lúc
 * - Team không vượt quá số trận tối đa trong 1 ngày
 * - Team phải có khoảng nghỉ tối thiểu giữa các trận
 * - Match phải được xếp sau các match con (dependency)
 * 
 * Soft Constraints (Weights):
 * - PreferEarlier: Ưu tiên xếp sớm
 * - PreferBalancedVenueUsage: Cân bằng sử dụng venue
 * - PreferFairRest: Công bằng về thời gian nghỉ giữa các team
 */
@Service
public class GenerateScheduleService implements IGenerateScheduleService {

    private final BracketRepository bracketRepository;
    private final BracketVersionRepository bracketVersionRepository;
    private final MatchRepository matchRepository;
    private final MatchRelationRepository matchRelationRepository;
    private final VenueRepository venueRepository;
    private final Random random = new Random();

    public GenerateScheduleService(
            BracketRepository bracketRepository,
            BracketVersionRepository bracketVersionRepository,
            MatchRepository matchRepository,
            MatchRelationRepository matchRelationRepository,
            VenueRepository venueRepository) {
        this.bracketRepository = bracketRepository;
        this.bracketVersionRepository = bracketVersionRepository;
        this.matchRepository = matchRepository;
        this.matchRelationRepository = matchRelationRepository;
        this.venueRepository = venueRepository;
    }

    /**
     * Phương thức chính: Sinh lịch thi đấu preview
     * 
     * Quy trình:
     * 1. Validate input (rule config, bracket, matches)
     * 2. Load dữ liệu: matches, venues, dependencies
     * 3. Tạo danh sách time slots khả dụng
     * 4. Tính thời gian sớm nhất cho mỗi match (dựa trên dependency)
     * 5. Chạy thuật toán forward scheduling nhiều lần (multi-run)
     * 6. Chọn lịch tốt nhất dựa trên số trận không thể xếp được và điểm số
     * 
     * @param tournamentId ID giải đấu
     * @param bracketId    ID bracket
     * @param ruleConfig   Cấu hình quy tắc xếp lịch
     * @return ScheduleVersionDetailDTO chứa lịch thi đấu đã được xếp
     */
    @Override
    public ScheduleVersionDetailDTO generatePreview(Long tournamentId, Long bracketId,
            ScheduleRuleConfigDTO ruleConfig) {
        // ================== BƯỚC 1: VALIDATE INPUT ==================
        // Validate rule config
        if (ruleConfig == null) {
            throw new IllegalArgumentException("Schedule rule config is required");
        }
        if (ruleConfig.getStartDate() == null) {
            throw new IllegalArgumentException("Start date is required");
        }
        if (ruleConfig.getEndDate() == null) {
            throw new IllegalArgumentException("End date is required");
        }
        if (ruleConfig.getWorkStart() == null) {
            throw new IllegalArgumentException("Work start time is required");
        }
        if (ruleConfig.getWorkEnd() == null) {
            throw new IllegalArgumentException("Work end time is required");
        }
        if (ruleConfig.getMatchDuration() <= 0) {
            throw new IllegalArgumentException("Match duration must be greater than 0");
        }
        if (ruleConfig.getStartDate().isAfter(ruleConfig.getEndDate())) {
            throw new IllegalArgumentException("Start date must be before or equal to end date");
        }

        // ================== BƯỚC 2: LOAD DỮ LIỆU ==================
        // Validate bracket và load matches từ bracket version hiện tại
        Bracket bracket = bracketRepository.findByIdAndTournament_Id(bracketId, tournamentId)
                .orElseThrow(() -> new NotFoundException(
                        "Bracket not found with ID: " + bracketId + " for tournament: " + tournamentId));

        Long bracketVersionId = bracket.getBracketVersionId();
        if (bracketVersionId == null) {
            throw new NotFoundException("Bracket version ID is not set for bracket: " + bracket.getId());
        }

        BracketVersion currentVersion = bracketVersionRepository.findById(bracketVersionId)
                .orElseThrow(() -> new NotFoundException("Bracket version not found with ID: " + bracketVersionId));

        if (!currentVersion.getBracket().getId().equals(bracket.getId())) {
            throw new IllegalArgumentException("Bracket version does not belong to the specified bracket");
        }

        List<Match> matches = matchRepository.findByBracketRound_BracketVersion_Id(currentVersion.getId());
        if (matches == null || matches.isEmpty()) {
            throw new NotFoundException("No matches found for bracket version: " + currentVersion.getId());
        }

        // Xây dựng map quan hệ parent-child giữa các matches
        // Key: matchId, Value: danh sách các match con (child matches)
        Map<Long, List<MatchRelation>> childRelationsMap = new HashMap<>();
        for (Match match : matches) {
            List<MatchRelation> relations = matchRelationRepository.findByParentMatch_Id(match.getId());
            childRelationsMap.put(match.getId(), relations);
        }

        // Nhóm matches theo round number để xử lý theo thứ tự vòng đấu
        Map<Integer, List<Match>> matchesByRound = matches.stream()
                .collect(Collectors.groupingBy(m -> m.getBracketRound().getRoundNumber()));

        // Chuyển đổi MatchRelation thành map đơn giản hơn: matchId -> [childMatchId1,
        // childMatchId2, ...]
        Map<Long, List<Long>> childMatchesMap = new HashMap<>();
        for (Map.Entry<Long, List<MatchRelation>> entry : childRelationsMap.entrySet()) {
            List<Long> childIds = entry.getValue().stream()
                    .map(rel -> rel.getChildMatch().getId())
                    .collect(Collectors.toList());
            childMatchesMap.put(entry.getKey(), childIds);
        }

        // Load danh sách venues từ rule config
        List<Venue> venues = new ArrayList<>();
        if (ruleConfig.getVenueIds() != null && !ruleConfig.getVenueIds().isEmpty()) {
            venues = venueRepository.findAllByIdIn(ruleConfig.getVenueIds());
            if (venues.isEmpty()) {
                throw new IllegalArgumentException("No valid venues found for the provided venue IDs");
            }
        } else {
            throw new IllegalArgumentException("At least one venue is required");
        }

        // ================== BƯỚC 3: TẠO TIME SLOTS ==================
        // Tạo danh sách tất cả các time slot khả dụng trong khoảng thời gian cho phép
        List<TimeSlot> candidateSlots = generateTimeSlots(ruleConfig, venues);

        // ================== BƯỚC 4: TÍNH THỜI GIAN SỚM NHẤT ==================
        // Tính thời gian sớm nhất mà mỗi match có thể được xếp
        // (dựa trên dependency: match phải được xếp sau các match con)
        Map<Long, LocalDateTime> earliestTimeMap = calculateEarliestTimes(
                matches, childMatchesMap, matchesByRound, ruleConfig);

        // ================== BƯỚC 5: MULTI-RUN OPTIMIZATION ==================
        // Chạy thuật toán forward scheduling nhiều lần với thứ tự khác nhau
        // để tìm lịch tốt nhất
        List<ScheduleMatchDTO> bestSchedule = null;
        double bestScore = Double.MAX_VALUE;
        int bestUnschedulableCount = Integer.MAX_VALUE;

        int runs = 5; // Số lần chạy thuật toán
        for (int run = 0; run < runs; run++) {
            // Chạy forward scheduling với thứ tự khác nhau ở mỗi lần chạy
            List<ScheduleMatchDTO> schedule = forwardSchedule(
                    matches, matchesByRound, childMatchesMap, candidateSlots,
                    earliestTimeMap, ruleConfig, venues, run);

            // Đếm số trận không thể xếp được
            int unschedulableCount = matches.size() - schedule.size();

            // Tính điểm số của lịch này (càng thấp càng tốt)
            double score = calculateTotalScore(schedule, matches, ruleConfig, venues);
            double LARGE_PENALTY = 10000.0; // Penalty lớn cho mỗi trận không xếp được
            score += unschedulableCount * LARGE_PENALTY;

            // Cập nhật lịch tốt nhất nếu:
            // - Có ít trận không xếp được hơn, HOẶC
            // - Cùng số trận không xếp được nhưng điểm số thấp hơn
            if (unschedulableCount < bestUnschedulableCount ||
                    (unschedulableCount == bestUnschedulableCount && score < bestScore)) {
                bestScore = score;
                bestSchedule = schedule;
                bestUnschedulableCount = unschedulableCount;
            }
        }

        return ScheduleVersionDetailDTO.builder()
                .rule(ruleConfig)
                .schedules(bestSchedule != null ? bestSchedule : new ArrayList<>())
                .build();
    }

    /**
     * Tạo danh sách tất cả các time slot khả dụng
     * 
     * Time slot = một khoảng thời gian có thể xếp một trận đấu tại một venue cụ thể
     * 
     * Logic:
     * - Duyệt từ startDate đến endDate
     * - Bỏ qua các ngày trong blackDays
     * - Chia mỗi ngày thành 2 buổi: sáng (đến 12h) và chiều (từ 13h)
     * - Tạo slots với khoảng cách = matchDuration
     * - Bỏ qua các slots trùng với blackHours
     * - Tạo slot cho mỗi venue
     * 
     * @param ruleConfig Cấu hình quy tắc
     * @param venues     Danh sách venues
     * @return Danh sách time slots khả dụng
     */
    private List<TimeSlot> generateTimeSlots(ScheduleRuleConfigDTO ruleConfig, List<Venue> venues) {
        List<TimeSlot> slots = new ArrayList<>();
        LocalDate currentDate = ruleConfig.getStartDate();
        LocalDate endDate = ruleConfig.getEndDate();
        int matchDuration = ruleConfig.getMatchDuration();

        if (currentDate == null || endDate == null) {
            throw new IllegalArgumentException("Start date and end date cannot be null");
        }
        if (ruleConfig.getWorkStart() == null || ruleConfig.getWorkEnd() == null) {
            throw new IllegalArgumentException("Work start and end times cannot be null");
        }

        // Lấy danh sách ngày đen và giờ đen (không được xếp lịch)
        List<LocalDate> blackDays = ruleConfig.getBlackDays() != null ? ruleConfig.getBlackDays() : new ArrayList<>();
        List<BlackHour> blackHours = ruleConfig.getBlackHours() != null ? ruleConfig.getBlackHours()
                : new ArrayList<>();

        // Duyệt từng ngày trong khoảng thời gian
        while (!currentDate.isAfter(endDate)) {
            // Bỏ qua ngày đen
            if (blackDays.contains(currentDate)) {
                currentDate = currentDate.plusDays(1);
                continue;
            }

            LocalTime workStart = ruleConfig.getWorkStart();
            LocalTime workEnd = ruleConfig.getWorkEnd();

            // Buổi sáng: từ workStart đến 12h00 (hoặc workEnd nếu sớm hơn)
            LocalTime morningEnd = LocalTime.of(12, 0);
            if (workStart.isBefore(morningEnd) && workEnd.isAfter(workStart)) {
                LocalTime sessionEnd = workEnd.isBefore(morningEnd) ? workEnd : morningEnd;
                addSlotsForTimeRange(slots, currentDate, workStart, sessionEnd, matchDuration, blackHours, venues);
            }

            // Buổi chiều: từ 13h00 đến workEnd (hoặc workStart nếu muộn hơn)
            LocalTime afternoonStart = LocalTime.of(13, 0);
            if (afternoonStart.isBefore(workEnd)) {
                LocalTime sessionStart = workStart.isAfter(afternoonStart) ? workStart : afternoonStart;
                addSlotsForTimeRange(slots, currentDate, sessionStart, workEnd, matchDuration, blackHours, venues);
            }

            currentDate = currentDate.plusDays(1);
        }

        return slots;
    }

    /**
     * Thêm các time slots vào danh sách trong một khoảng thời gian cụ thể
     * 
     * @param slots         Danh sách slots để thêm vào
     * @param date          Ngày
     * @param start         Thời gian bắt đầu
     * @param end           Thời gian kết thúc
     * @param matchDuration Độ dài một trận đấu (phút)
     * @param blackHours    Danh sách giờ đen (không được xếp lịch)
     * @param venues        Danh sách venues
     */
    private void addSlotsForTimeRange(List<TimeSlot> slots, LocalDate date, LocalTime start, LocalTime end,
            int matchDuration, List<BlackHour> blackHours, List<Venue> venues) {
        LocalTime current = start;

        // Tạo slots với khoảng cách = matchDuration
        while (current.plusMinutes(matchDuration).isBefore(end) || current.plusMinutes(matchDuration).equals(end)) {
            LocalTime slotEnd = current.plusMinutes(matchDuration);

            // Kiểm tra xem slot này có trùng với giờ đen không
            boolean isBlackHour = false;
            for (BlackHour bh : blackHours) {
                if (isTimeOverlap(current, slotEnd, bh.getStart(), bh.getEnd())) {
                    isBlackHour = true;
                    break;
                }
            }

            // Nếu không phải giờ đen, tạo slot cho mỗi venue
            if (!isBlackHour) {
                for (Venue venue : venues) {
                    slots.add(new TimeSlot(date, current, slotEnd, venue.getId()));
                }
            }

            // Di chuyển đến slot tiếp theo
            current = current.plusMinutes(matchDuration);
        }
    }

    /**
     * Kiểm tra xem 2 khoảng thời gian có trùng nhau không
     * 
     * @param start1 Bắt đầu khoảng 1
     * @param end1   Kết thúc khoảng 1
     * @param start2 Bắt đầu khoảng 2
     * @param end2   Kết thúc khoảng 2
     * @return true nếu 2 khoảng thời gian trùng nhau
     */
    private boolean isTimeOverlap(LocalTime start1, LocalTime end1, LocalTime start2, LocalTime end2) {
        return start1.isBefore(end2) && start2.isBefore(end1);
    }

    /**
     * Tính thời gian sớm nhất mà một match có thể được xếp (lower bound)
     * 
     * Dựa trên round number: round càng cao thì cần thời gian càng nhiều
     * (vì các round trước phải được xếp trước)
     * 
     * @param match      Match cần tính
     * @param ruleConfig Cấu hình quy tắc
     * @return Thời gian sớm nhất có thể xếp match này
     */
    private LocalDateTime calculateEarliestLowerBound(Match match, ScheduleRuleConfigDTO ruleConfig) {
        int roundNumber = match.getBracketRound().getRoundNumber();
        LocalDateTime baseStart = LocalDateTime.of(ruleConfig.getStartDate(), ruleConfig.getWorkStart());

        // Round 1 có thể xếp ngay từ đầu
        // Round N cần thời gian = (N-1) * (matchDuration + minRestBetweenRounds)
        if (roundNumber > 1) {
            long additionalMinutes = (roundNumber - 1L) *
                    (ruleConfig.getMatchDuration() + ruleConfig.getMinRestBetweenRounds());
            return baseStart.plusMinutes(additionalMinutes);
        }
        return baseStart;
    }

    /**
     * Tính thời gian sớm nhất cho tất cả các matches
     * 
     * Xử lý theo thứ tự round từ thấp đến cao.
     * Với mỗi match:
     * - Nếu có match con: thời gian sớm nhất = thời gian kết thúc của match con
     * muộn nhất + minRestBetweenRounds
     * - Nếu không có match con: thời gian sớm nhất = baseStart (hoặc dựa trên round
     * number)
     * 
     * @param matches         Danh sách tất cả matches
     * @param childMatchesMap Map: matchId -> [childMatchId1, childMatchId2, ...]
     * @param matchesByRound  Map: roundNumber -> [match1, match2, ...]
     * @param ruleConfig      Cấu hình quy tắc
     * @return Map: matchId -> thời gian sớm nhất có thể xếp
     */
    private Map<Long, LocalDateTime> calculateEarliestTimes(
            List<Match> matches,
            Map<Long, List<Long>> childMatchesMap,
            Map<Integer, List<Match>> matchesByRound,
            ScheduleRuleConfigDTO ruleConfig) {

        Map<Long, LocalDateTime> earliestTimeMap = new HashMap<>();
        Map<Long, LocalDateTime> matchEndTimeMap = new HashMap<>(); // Lưu thời gian kết thúc của mỗi match

        // Sắp xếp rounds theo thứ tự tăng dần để xử lý từ round đầu đến round cuối
        List<Integer> sortedRounds = matchesByRound.keySet().stream()
                .sorted()
                .collect(Collectors.toList());

        LocalDateTime baseStart = LocalDateTime.of(ruleConfig.getStartDate(), ruleConfig.getWorkStart());

        // Xử lý từng round theo thứ tự
        for (Integer round : sortedRounds) {
            List<Match> roundMatches = matchesByRound.get(round);

            for (Match match : roundMatches) {
                // Bắt đầu với thời gian cơ bản
                LocalDateTime earliest = baseStart;

                // Kiểm tra dependency: match này có match con không?
                List<Long> children = childMatchesMap.get(match.getId());
                if (children != null && !children.isEmpty()) {
                    // Tìm thời gian kết thúc muộn nhất của các match con
                    LocalDateTime maxChildEnd = null;
                    for (Long childId : children) {
                        LocalDateTime childEnd = matchEndTimeMap.get(childId);
                        if (childEnd != null) {
                            if (maxChildEnd == null || childEnd.isAfter(maxChildEnd)) {
                                maxChildEnd = childEnd;
                            }
                        }
                    }

                    // Nếu tìm thấy match con đã được xếp, thì match này phải được xếp sau match con
                    // muộn nhất
                    if (maxChildEnd != null) {
                        earliest = maxChildEnd.plusMinutes(ruleConfig.getMinRestBetweenRounds());
                    }
                }

                // Lưu thời gian sớm nhất và thời gian kết thúc của match này
                earliestTimeMap.put(match.getId(), earliest);
                matchEndTimeMap.put(match.getId(), earliest.plusMinutes(ruleConfig.getMatchDuration()));
            }
        }

        return earliestTimeMap;
    }

    /**
     * Thuật toán Forward Scheduling: Xếp lịch từ vòng đầu đến vòng cuối
     * 
     * Quy trình:
     * 1. Khởi tạo các tracking maps (team, venue, round)
     * 2. Lặp qua các rounds theo thứ tự
     * 3. Với mỗi match trong round:
     * - Kiểm tra dependency (match con đã được xếp chưa)
     * - Tìm các slot khả dụng (pass hard constraints)
     * - Tính điểm cho mỗi slot (soft constraints)
     * - Chọn slot tốt nhất
     * - Cập nhật tracking maps
     * 4. Retry nếu còn matches chưa được xếp
     * 
     * @param allMatches      Tất cả matches
     * @param matchesByRound  Map: roundNumber -> [match1, match2, ...]
     * @param childMatchesMap Map: matchId -> [childMatchId1, childMatchId2, ...]
     * @param candidateSlots  Danh sách time slots khả dụng
     * @param earliestTimeMap Map: matchId -> thời gian sớm nhất
     * @param ruleConfig      Cấu hình quy tắc
     * @param venues          Danh sách venues
     * @param runNumber       Số lần chạy (để shuffle thứ tự matches)
     * @return Danh sách matches đã được xếp lịch
     */
    private List<ScheduleMatchDTO> forwardSchedule(
            List<Match> allMatches,
            Map<Integer, List<Match>> matchesByRound,
            Map<Long, List<Long>> childMatchesMap,
            List<TimeSlot> candidateSlots,
            Map<Long, LocalDateTime> earliestTimeMap,
            ScheduleRuleConfigDTO ruleConfig,
            List<Venue> venues,
            int runNumber) {

        // ================== KHỞI TẠO TRACKING MAPS ==================
        // Tracking thời gian trận cuối cùng của mỗi team
        Map<Long, LocalDateTime> teamLastMatchTime = new HashMap<>();
        // Tracking ngày trận cuối cùng của mỗi team
        Map<Long, LocalDate> teamLastMatchDate = new HashMap<>();
        // Tracking các slot đã được gán cho mỗi venue
        Map<Long, List<SlotAssignment>> venueAssignments = new HashMap<>();
        // Tracking các slot đã được gán cho mỗi team
        Map<Long, List<SlotAssignment>> teamAssignments = new HashMap<>();
        // Map để tra cứu venue nhanh
        Map<Long, Venue> venueById = venues.stream()
                .collect(Collectors.toMap(Venue::getId, v -> v));

        // Tracking số trận mỗi team đã chơi trong mỗi ngày
        Map<LocalDate, Map<Long, Integer>> teamMatchesPerDay = new HashMap<>();

        // Tracking thời gian đã xếp cho mỗi round (để tránh xếp cùng giờ)
        Map<Integer, List<LocalDateTime>> roundScheduledTimes = new HashMap<>();
        // Tracking venue-time đã sử dụng trong mỗi round (để tránh trùng)
        Map<Integer, Set<String>> roundVenueTimeUsage = new HashMap<>();

        List<Long> unschedulableMatches = new ArrayList<>();

        // Sắp xếp rounds theo thứ tự tăng dần
        List<Integer> sortedRounds = matchesByRound.keySet().stream()
                .sorted()
                .collect(Collectors.toList());

        // Danh sách lịch đã xếp
        List<ScheduleMatchDTO> schedule = new ArrayList<>();

        // Tracking matches đã xếp và chưa xếp
        Set<Long> scheduledMatchIds = new HashSet<>();
        Set<Long> unscheduledMatchIds = new HashSet<>();
        for (Match m : allMatches) {
            unscheduledMatchIds.add(m.getId());
        }

        // Số lần retry tối đa (để xử lý các matches không thể xếp ngay do dependency)
        int maxRetries = sortedRounds.size() + 2;
        // ================== VÒNG LẶP RETRY ==================
        // Retry để xử lý các matches không thể xếp ngay do dependency
        for (int retry = 0; retry < maxRetries && !unscheduledMatchIds.isEmpty(); retry++) {
            boolean anyScheduledThisRound = false;

            // Xử lý từng round theo thứ tự
            for (Integer round : sortedRounds) {
                List<Match> roundMatches = matchesByRound.get(round);
                if (roundMatches == null || roundMatches.isEmpty()) {
                    continue;
                }

                // Lọc ra các matches trong round này chưa được xếp
                List<Match> unscheduledRoundMatches = roundMatches.stream()
                        .filter(m -> unscheduledMatchIds.contains(m.getId()))
                        .collect(Collectors.toList());

                if (unscheduledRoundMatches.isEmpty()) {
                    continue;
                }

                // Shuffle thứ tự matches ở lần chạy đầu tiên (runNumber > 0) để tạo đa dạng
                if (retry == 0 && runNumber > 0) {
                    Collections.shuffle(unscheduledRoundMatches, new Random(runNumber * 1000));
                }

                // Sắp xếp theo thời gian sớm nhất (earliest lower bound)
                unscheduledRoundMatches.sort(Comparator.comparing(m -> calculateEarliestLowerBound(m, ruleConfig)));

                // Xử lý từng match trong round
                for (Match match : unscheduledRoundMatches) {
                    // Bỏ qua nếu đã được xếp
                    if (scheduledMatchIds.contains(match.getId())) {
                        continue;
                    }

                    // Tính thời gian sớm nhất dựa trên round number
                    LocalDateTime dynamicEarliest = calculateEarliestLowerBound(match, ruleConfig);

                    // ================== KIỂM TRA DEPENDENCY ==================
                    // Kiểm tra xem match này có match con không và match con đã được xếp chưa
                    List<Long> children = childMatchesMap.get(match.getId());
                    if (children != null && !children.isEmpty()) {
                        List<LocalDateTime> childAssignedEnds = new ArrayList<>();
                        boolean allChildrenScheduled = true;

                        // Kiểm tra tất cả match con đã được xếp chưa
                        for (Long childId : children) {
                            if (!scheduledMatchIds.contains(childId)) {
                                allChildrenScheduled = false;
                                break;
                            } else {
                                // Lấy thời gian kết thúc của match con
                                ScheduleMatchDTO childSchedule = schedule.stream()
                                        .filter(s -> s.getMatchId().equals(childId))
                                        .findFirst()
                                        .orElse(null);

                                if (childSchedule != null) {
                                    LocalDateTime childEnd = LocalDateTime.of(
                                            childSchedule.getDate(),
                                            childSchedule.getTime())
                                            .plusMinutes(ruleConfig.getMatchDuration());
                                    childAssignedEnds.add(childEnd);
                                }
                            }
                        }

                        // Nếu tất cả match con đã được xếp, cập nhật thời gian sớm nhất
                        if (allChildrenScheduled && !childAssignedEnds.isEmpty()) {
                            LocalDateTime maxChildEnd = Collections.max(childAssignedEnds);
                            LocalDateTime childBasedEarliest = maxChildEnd
                                    .plusMinutes(ruleConfig.getMinRestBetweenRounds());
                            // Lấy max giữa thời gian dựa trên round và thời gian dựa trên dependency
                            if (childBasedEarliest.isAfter(dynamicEarliest)) {
                                dynamicEarliest = childBasedEarliest;
                            }
                        } else if (!allChildrenScheduled) {
                            // Nếu còn match con chưa xếp, bỏ qua match này (sẽ retry sau)
                            continue;
                        }
                    }

                    // ================== TÌM CÁC SLOT KHẢ DỤNG ==================
                    Long teamAId = match.getTeamA() != null ? match.getTeamA().getId() : null;
                    Long teamBId = match.getTeamB() != null ? match.getTeamB().getId() : null;

                    List<TimeSlotCandidate> validCandidates = new ArrayList<>();

                    // Duyệt qua tất cả candidate slots
                    for (TimeSlot slot : candidateSlots) {
                        LocalDateTime slotStart = LocalDateTime.of(slot.date, slot.startTime);

                        // Bỏ qua slot trước thời gian sớm nhất
                        if (slotStart.isBefore(dynamicEarliest)) {
                            continue;
                        }

                        // Kiểm tra slot có pass hard constraints không
                        if (isValidSlot(slot, match, teamAId, teamBId, ruleConfig,
                                venueAssignments, teamAssignments, teamMatchesPerDay, venueById,
                                teamLastMatchTime, teamLastMatchDate)) {
                            // Kiểm tra xem slot này đã được dùng trong round này chưa (tránh trùng
                            // venue-time)
                            String venueTimeKey = buildVenueTimeKey(slot);
                            Set<String> usedVenueTimes = roundVenueTimeUsage.getOrDefault(
                                    match.getBracketRound().getRoundNumber(), Collections.emptySet());
                            if (usedVenueTimes.contains(venueTimeKey)) {
                                continue;
                            }

                            // Tính điểm cho slot này (soft constraints)
                            double score = calculateSlotScore(slot, match, teamAId, teamBId,
                                    teamLastMatchTime, venueAssignments, ruleConfig, dynamicEarliest, venues,
                                    roundScheduledTimes, match.getBracketRound().getRoundNumber());
                            validCandidates.add(new TimeSlotCandidate(slot, score));
                        }
                    }

                    // ================== CHỌN SLOT TỐT NHẤT ==================
                    TimeSlot selectedSlot;

                    if (validCandidates.isEmpty()) {
                        // Không có slot khả dụng, thử fallback (có thể vi phạm một số constraints)
                        selectedSlot = selectFallbackSlot(candidateSlots, dynamicEarliest, ruleConfig, venues);
                        if (selectedSlot == null) {
                            continue; // Không thể xếp match này
                        }
                    } else {
                        // Sắp xếp theo điểm số (càng thấp càng tốt)
                        validCandidates.sort(Comparator.comparingDouble(c -> c.score));
                        // Lấy top 5 candidates tốt nhất
                        int topN = Math.min(5, validCandidates.size());
                        List<TimeSlotCandidate> topCandidates = validCandidates.subList(0, topN);

                        // Nếu có nhiều hơn 1 candidate, áp dụng tie-breaking
                        if (topCandidates.size() > 1) {
                            double bestScore = topCandidates.get(0).score;
                            // Ngưỡng: các candidate có điểm số gần bằng bestScore (trong vòng 10% hoặc 50
                            // điểm)
                            double scoreThreshold = Math.max(bestScore * 0.1, 50.0);

                            // Lọc ra các candidate có điểm số gần bằng best nhất
                            List<TimeSlotCandidate> bestScoredCandidates = topCandidates.stream()
                                    .filter(c -> Math.abs(c.score - bestScore) <= scoreThreshold)
                                    .collect(Collectors.toList());

                            // Nếu vẫn còn nhiều candidate, sắp xếp lại theo:
                            // 1) Ưu tiên thời gian đã có nhiều trận cùng giờ trong round (để tập trung)
                            // 2) Ưu tiên venue có ít trận đồng thời hơn
                            if (bestScoredCandidates.size() > 1) {
                                int currentRound = match.getBracketRound().getRoundNumber();
                                List<LocalDateTime> scheduledTimesInRound = roundScheduledTimes.getOrDefault(
                                        currentRound,
                                        new ArrayList<>());

                                bestScoredCandidates.sort((c1, c2) -> {
                                    LocalDateTime c1Start = LocalDateTime.of(c1.slot.date, c1.slot.startTime);
                                    LocalDateTime c2Start = LocalDateTime.of(c2.slot.date, c2.slot.startTime);

                                    // Đếm số trận đã xếp cùng giờ trong round này
                                    long c1SameTimeInRound = scheduledTimesInRound.stream()
                                            .filter(t -> Math
                                                    .abs(java.time.Duration.between(t, c1Start).toMinutes()) < 1)
                                            .count();
                                    long c2SameTimeInRound = scheduledTimesInRound.stream()
                                            .filter(t -> Math
                                                    .abs(java.time.Duration.between(t, c2Start).toMinutes()) < 1)
                                            .count();
                                    int timeComparison = Long.compare(c1SameTimeInRound, c2SameTimeInRound);
                                    if (timeComparison != 0) {
                                        return timeComparison; // Ưu tiên thời gian đã có nhiều trận hơn
                                    }

                                    // Nếu cùng số trận cùng giờ, so sánh số trận đồng thời tại venue
                                    List<SlotAssignment> v1 = venueAssignments.getOrDefault(c1.slot.venueId,
                                            new ArrayList<>());
                                    List<SlotAssignment> v2 = venueAssignments.getOrDefault(c2.slot.venueId,
                                            new ArrayList<>());
                                    long concurrent1 = v1.stream()
                                            .filter(a -> {
                                                LocalDateTime sStart = a.start();
                                                LocalDateTime sEnd = a.end();
                                                LocalDateTime c1End = c1Start
                                                        .plusMinutes(ruleConfig.getMatchDuration());
                                                return c1Start.isBefore(sEnd) && c1End.isAfter(sStart);
                                            })
                                            .count();
                                    long concurrent2 = v2.stream()
                                            .filter(a -> {
                                                LocalDateTime sStart = a.start();
                                                LocalDateTime sEnd = a.end();
                                                LocalDateTime c2End = c2Start
                                                        .plusMinutes(ruleConfig.getMatchDuration());
                                                return c2Start.isBefore(sEnd) && c2End.isAfter(sStart);
                                            })
                                            .count();
                                    return Long.compare(concurrent1, concurrent2); // Ưu tiên venue có ít trận đồng thời
                                                                                   // hơn
                                });
                                topCandidates = bestScoredCandidates;
                            }
                        }

                        // Chọn ngẫu nhiên từ top candidates (để tạo đa dạng)
                        TimeSlotCandidate selected = topCandidates.get(random.nextInt(topCandidates.size()));
                        selectedSlot = selected.slot;
                    }

                    // ================== CẬP NHẬT TRACKING MAPS ==================
                    LocalDateTime matchStart = LocalDateTime.of(selectedSlot.date, selectedSlot.startTime);
                    LocalDateTime matchEnd = matchStart.plusMinutes(ruleConfig.getMatchDuration());
                    SlotAssignment assignment = new SlotAssignment(matchStart, matchEnd);

                    LocalDate matchDate = selectedSlot.date;

                    // Cập nhật tracking cho team A
                    if (teamAId != null) {
                        teamLastMatchTime.put(teamAId, matchEnd);
                        teamLastMatchDate.put(teamAId, matchDate);
                        teamAssignments.computeIfAbsent(teamAId, k -> new ArrayList<>()).add(assignment);
                        Map<Long, Integer> teamsOnDate = teamMatchesPerDay.computeIfAbsent(matchDate,
                                k -> new HashMap<>());
                        teamsOnDate.put(teamAId, teamsOnDate.getOrDefault(teamAId, 0) + 1);
                    }
                    // Cập nhật tracking cho team B
                    if (teamBId != null) {
                        teamLastMatchTime.put(teamBId, matchEnd);
                        teamLastMatchDate.put(teamBId, matchDate);
                        teamAssignments.computeIfAbsent(teamBId, k -> new ArrayList<>()).add(assignment);
                        Map<Long, Integer> teamsOnDate = teamMatchesPerDay.computeIfAbsent(matchDate,
                                k -> new HashMap<>());
                        teamsOnDate.put(teamBId, teamsOnDate.getOrDefault(teamBId, 0) + 1);
                    }

                    // Cập nhật tracking cho venue
                    venueAssignments.computeIfAbsent(selectedSlot.venueId, k -> new ArrayList<>()).add(assignment);

                    // Cập nhật tracking cho round
                    int matchRound = match.getBracketRound().getRoundNumber();
                    roundScheduledTimes.computeIfAbsent(matchRound, k -> new ArrayList<>()).add(matchStart);
                    roundVenueTimeUsage.computeIfAbsent(matchRound, k -> new HashSet<>())
                            .add(buildVenueTimeKey(selectedSlot));

                    // Lấy tên venue
                    Venue selectedVenue = venues.stream()
                            .filter(v -> v.getId().equals(selectedSlot.venueId))
                            .findFirst()
                            .orElse(null);
                    String location = selectedVenue != null ? selectedVenue.getName() : "";

                    // Thêm vào lịch đã xếp
                    schedule.add(ScheduleMatchDTO.builder()
                            .matchId(match.getId())
                            .date(selectedSlot.date)
                            .time(selectedSlot.startTime)
                            .location(location)
                            .build());

                    // Đánh dấu match đã được xếp
                    scheduledMatchIds.add(match.getId());
                    unscheduledMatchIds.remove(match.getId());
                    anyScheduledThisRound = true;
                }
            }

            // Nếu không xếp được match nào trong lần retry này, dừng lại
            if (!anyScheduledThisRound) {
                break;
            }
        }

        // Lưu danh sách matches không thể xếp được
        if (!unscheduledMatchIds.isEmpty()) {
            unschedulableMatches.addAll(unscheduledMatchIds);
        }

        return schedule;
    }

    private boolean isValidSlot(
            TimeSlot slot,
            Match match,
            Long teamAId,
            Long teamBId,
            ScheduleRuleConfigDTO ruleConfig,
            Map<Long, List<SlotAssignment>> venueAssignments,
            Map<Long, List<SlotAssignment>> teamAssignments,
            Map<LocalDate, Map<Long, Integer>> teamMatchesPerDay,
            Map<Long, Venue> venueById,
            Map<Long, LocalDateTime> teamLastMatchTime,
            Map<Long, LocalDate> teamLastMatchDate) {

        // Thời gian bắt đầu / kết thúc giả định của trận nếu xếp vào slot này
        LocalDateTime slotStart = LocalDateTime.of(slot.date, slot.startTime);
        LocalDateTime slotEnd = slotStart.plusMinutes(ruleConfig.getMatchDuration());

        // Lấy venue tương ứng với slot
        Venue venue = venueById.get(slot.venueId);
        if (venue == null) {
            return false;
        }

        // HARD CONSTRAINT 1: Venue còn chỗ (không vượt quá số trận tối đa cùng lúc)
        if (!isVenueAvailable(slot.venueId, slotStart, slotEnd, venueAssignments, venue.getMaxConcurrentMatches())) {
            return false;
        }

        // HARD CONSTRAINT 2: Team A khả dụng trong khoảng thời gian này
        if (teamAId != null) {
            if (!isTeamAvailable(teamAId, slotStart, slotEnd, ruleConfig,
                    teamLastMatchTime, teamMatchesPerDay, teamLastMatchDate)) {
                return false;
            }
            // Không bị trùng giờ với trận nào khác của team A
            if (hasOverlap(teamAssignments.get(teamAId), slotStart, slotEnd)) {
                return false;
            }
        }

        // HARD CONSTRAINT 3: Team B khả dụng trong khoảng thời gian này
        if (teamBId != null) {
            if (!isTeamAvailable(teamBId, slotStart, slotEnd, ruleConfig,
                    teamLastMatchTime, teamMatchesPerDay, teamLastMatchDate)) {
                return false;
            }
            // Không bị trùng giờ với trận nào khác của team B
            if (hasOverlap(teamAssignments.get(teamBId), slotStart, slotEnd)) {
                return false;
            }
        }

        return true;
    }

    private boolean isTeamAvailable(
            Long teamId,
            LocalDateTime slotStart,
            LocalDateTime slotEnd,
            ScheduleRuleConfigDTO ruleConfig,
            Map<Long, LocalDateTime> teamLastMatchTime,
            Map<LocalDate, Map<Long, Integer>> teamMatchesPerDay,
            Map<Long, LocalDate> teamLastMatchDate) {
        // ================== KIỂM TRA TEAM CÓ THỂ THAM GIA SLOT NÀY KHÔNG
        // ==================
        // Gồm 2 phần:
        // 1) Không vượt quá số trận tối đa trong 1 ngày
        // 2) Đảm bảo khoảng nghỉ tối thiểu giữa 2 trận trong cùng ngày
        LocalDate slotDate = slotStart.toLocalDate();
        LocalDate lastMatchDate = teamLastMatchDate.get(teamId);

        // 1) Giới hạn số trận / ngày
        Map<Long, Integer> teamsOnDate = teamMatchesPerDay.get(slotDate);
        if (teamsOnDate != null) {
            int matchesToday = teamsOnDate.getOrDefault(teamId, 0);
            if (matchesToday >= ruleConfig.getMaxMatchesPerTeamPerDay()) {
                return false;
            }
        }

        // 2) Giới hạn khoảng nghỉ tối thiểu giữa 2 trận trong cùng ngày
        LocalDateTime lastMatchTime = teamLastMatchTime.get(teamId);
        if (lastMatchTime != null) {
            if (lastMatchDate != null && slotDate.equals(lastMatchDate)) {
                long minutesBetween = java.time.Duration.between(lastMatchTime, slotStart).toMinutes();
                if (minutesBetween < ruleConfig.getMinRestBetweenRounds()) {
                    return false;
                }
            }
        }

        return true;
    }

    /**
     * Tính điểm số cho một slot (điểm càng thấp càng tốt)
     * 
     * Áp dụng các soft constraints (weights):
     * 1. PreferEarlier: Ưu tiên xếp sớm
     * 2. PreferBalancedVenueUsage: Cân bằng sử dụng venue
     * 3. Penalty cho concurrent matches tại venue (tránh quá tải)
     * 4. Penalty cho cùng giờ trong round (khuyến khích tập trung)
     * 5. PreferFairRest: Công bằng về thời gian nghỉ giữa các team
     * 
     * @param slot                Slot cần tính điểm
     * @param match               Match cần xếp
     * @param teamAId             ID team A
     * @param teamBId             ID team B
     * @param teamLastMatchTime   Map: teamId -> thời gian trận cuối cùng
     * @param venueAssignments    Map: venueId -> danh sách assignments
     * @param ruleConfig          Cấu hình quy tắc
     * @param earliestTime        Thời gian sớm nhất có thể xếp
     * @param venues              Danh sách venues
     * @param roundScheduledTimes Map: roundNumber -> danh sách thời gian đã xếp
     * @param currentRound        Round hiện tại
     * @return Điểm số (càng thấp càng tốt)
     */
    private double calculateSlotScore(
            TimeSlot slot,
            Match match,
            Long teamAId,
            Long teamBId,
            Map<Long, LocalDateTime> teamLastMatchTime,
            Map<Long, List<SlotAssignment>> venueAssignments,
            ScheduleRuleConfigDTO ruleConfig,
            LocalDateTime earliestTime,
            List<Venue> venues,
            Map<Integer, List<LocalDateTime>> roundScheduledTimes,
            int currentRound) {

        LocalDateTime slotStart = LocalDateTime.of(slot.date, slot.startTime);
        double score = 0.0;

        WeightConfig weights = ruleConfig.getWeights();
        if (weights == null) {
            return score;
        }

        // 1. PreferEarlier: Penalty cho việc xếp muộn hơn thời gian sớm nhất
        if (weights.getPreferEarlier() != null && weights.getPreferEarlier() > 0) {
            long minutesLate = java.time.Duration.between(earliestTime, slotStart).toMinutes();
            if (minutesLate > 0) {
                score += minutesLate * weights.getPreferEarlier();
            }
        }

        // 2. PreferBalancedVenueUsage: Penalty nếu venue này đã được dùng nhiều hơn
        // trung bình
        if (weights.getPreferBalancedVenueUsage() != null && weights.getPreferBalancedVenueUsage() > 0) {
            if (venues.size() > 1) {
                List<SlotAssignment> currentVenueAssignments = venueAssignments.getOrDefault(slot.venueId,
                        new ArrayList<>());
                int currentVenueMatchCount = currentVenueAssignments.size();

                // Tính số trận trung bình mỗi venue
                int totalMatches = venueAssignments.values().stream()
                        .mapToInt(List::size)
                        .sum();
                double avgMatches = totalMatches / (double) venues.size();

                // Nếu venue này đã được dùng nhiều hơn trung bình, thêm penalty
                if (currentVenueMatchCount > avgMatches) {
                    double imbalance = currentVenueMatchCount - avgMatches;
                    score += imbalance * weights.getPreferBalancedVenueUsage();
                }
            }
        }

        // 3. Penalty cho concurrent matches tại venue này (tránh quá tải venue)
        List<SlotAssignment> venueSlots = venueAssignments.getOrDefault(slot.venueId, new ArrayList<>());
        long concurrentMatchesAtThisTime = venueSlots.stream()
                .filter(assignment -> {
                    LocalDateTime sStart = assignment.start();
                    LocalDateTime sEnd = assignment.end();
                    return slotStart.equals(sStart) ||
                            (slotStart.isBefore(sEnd)
                                    && slotStart.plusMinutes(ruleConfig.getMatchDuration()).isAfter(sStart));
                })
                .count();

        if (concurrentMatchesAtThisTime > 0) {
            // Penalty bình phương để tăng mạnh khi có nhiều trận đồng thời
            score += concurrentMatchesAtThisTime * concurrentMatchesAtThisTime * 10.0;
        }

        // 4. Penalty cho cùng giờ trong round (khuyến khích tập trung các trận cùng
        // giờ)
        List<LocalDateTime> scheduledTimesInRound = roundScheduledTimes.getOrDefault(currentRound, new ArrayList<>());
        long sameTimeInRound = scheduledTimesInRound.stream()
                .filter(scheduledTime -> {
                    long minutesDiff = Math.abs(java.time.Duration.between(scheduledTime, slotStart).toMinutes());
                    return minutesDiff < 1; // Cùng giờ (chênh lệch < 1 phút)
                })
                .count();

        if (sameTimeInRound > 0) {
            // Penalty bình phương lớn để khuyến khích tập trung
            score += sameTimeInRound * sameTimeInRound * 1000.0;
        }

        // 5. PreferFairRest: Penalty cho sự chênh lệch thời gian nghỉ giữa 2 team
        if (weights.getPreferFairRest() != null && weights.getPreferFairRest() > 0) {
            long gapA = Long.MAX_VALUE; // Khoảng nghỉ của team A
            long gapB = Long.MAX_VALUE; // Khoảng nghỉ của team B

            if (teamAId != null && teamLastMatchTime.containsKey(teamAId)) {
                gapA = java.time.Duration.between(teamLastMatchTime.get(teamAId), slotStart).toMinutes();
            }
            if (teamBId != null && teamLastMatchTime.containsKey(teamBId)) {
                gapB = java.time.Duration.between(teamLastMatchTime.get(teamBId), slotStart).toMinutes();
            }

            // Nếu cả 2 team đều có trận trước, tính sự chênh lệch
            if (gapA != Long.MAX_VALUE && gapB != Long.MAX_VALUE) {
                long difference = Math.abs(gapA - gapB);
                score += difference * weights.getPreferFairRest();
            }
        }

        return score;
    }

    /**
     * Tạo key duy nhất cho một venue-time slot
     * Format: "date|time|venueId"
     * 
     * @param slot Time slot
     * @return Key string
     */
    private String buildVenueTimeKey(TimeSlot slot) {
        return slot.date + "|" + slot.startTime + "|" + slot.venueId;
    }

    /**
     * Chọn fallback slot khi không có slot nào pass hard constraints
     * 
     * Fallback strategy:
     * 1. Tìm slot sớm nhất >= preferredStart
     * 2. Nếu không có, tạo synthetic slot tại preferredStart
     * 3. Nếu không có preferredStart, chọn slot sớm nhất
     * 
     * Lưu ý: Fallback slot có thể vi phạm một số constraints
     * 
     * @param candidateSlots Danh sách candidate slots
     * @param preferredStart Thời gian ưu tiên
     * @param ruleConfig     Cấu hình quy tắc
     * @param venues         Danh sách venues
     * @return Fallback slot hoặc null nếu không thể tạo
     */
    private TimeSlot selectFallbackSlot(List<TimeSlot> candidateSlots, LocalDateTime preferredStart,
            ScheduleRuleConfigDTO ruleConfig, List<Venue> venues) {
        // Nếu không có candidate slots, tạo synthetic slot
        if (candidateSlots == null || candidateSlots.isEmpty()) {
            if (preferredStart != null && !venues.isEmpty()) {
                return createSyntheticSlot(preferredStart, ruleConfig.getMatchDuration(), venues.get(0));
            }
            return null;
        }

        Comparator<TimeSlot> slotComparator = Comparator
                .comparing((TimeSlot ts) -> LocalDateTime.of(ts.date, ts.startTime));

        // Ưu tiên slot >= preferredStart
        if (preferredStart != null) {
            Optional<TimeSlot> matchingOrAfter = candidateSlots.stream()
                    .filter(slot -> !LocalDateTime.of(slot.date, slot.startTime).isBefore(preferredStart))
                    .min(slotComparator);
            if (matchingOrAfter.isPresent()) {
                return matchingOrAfter.get();
            }

            // Nếu không có slot >= preferredStart, tạo synthetic slot
            if (!venues.isEmpty()) {
                return createSyntheticSlot(preferredStart, ruleConfig.getMatchDuration(), venues.get(0));
            }
        }

        // Nếu không có preferredStart, chọn slot sớm nhất
        return candidateSlots.stream().min(slotComparator).orElse(candidateSlots.get(0));
    }

    /**
     * Tạo synthetic slot (slot giả) khi không có slot khả dụng
     * 
     * Synthetic slot có thể vi phạm một số constraints nhưng vẫn cho phép xếp lịch
     * 
     * @param start           Thời gian bắt đầu
     * @param durationMinutes Độ dài trận đấu (phút)
     * @param venue           Venue
     * @return Synthetic time slot
     */
    private TimeSlot createSyntheticSlot(LocalDateTime start, int durationMinutes, Venue venue) {
        LocalDateTime adjustedStart = start;
        LocalDateTime adjustedEnd = adjustedStart.plusMinutes(durationMinutes);
        return new TimeSlot(
                adjustedStart.toLocalDate(),
                adjustedStart.toLocalTime(),
                adjustedEnd.toLocalTime(),
                venue.getId());
    }

    /**
     * Kiểm tra venue còn chỗ không (hard constraint)
     * 
     * Venue có thể tổ chức nhiều trận đồng thời nhưng không vượt quá
     * maxConcurrentMatches
     * 
     * @param venueId              ID venue
     * @param slotStart            Thời gian bắt đầu slot
     * @param slotEnd              Thời gian kết thúc slot
     * @param venueAssignments     Map: venueId -> danh sách assignments đã xếp
     * @param maxConcurrentMatches Số trận tối đa có thể tổ chức đồng thời
     * @return true nếu venue còn chỗ
     */
    private boolean isVenueAvailable(
            Long venueId,
            LocalDateTime slotStart,
            LocalDateTime slotEnd,
            Map<Long, List<SlotAssignment>> venueAssignments,
            int maxConcurrentMatches) {

        List<SlotAssignment> assignments = venueAssignments.getOrDefault(venueId, List.of());
        // Đếm số trận đã xếp trùng thời gian với slot này
        long overlaps = assignments.stream()
                .filter(a -> slotStart.isBefore(a.end()) && slotEnd.isAfter(a.start()))
                .count();
        // Còn chỗ nếu số trận trùng < maxConcurrentMatches
        return overlaps < maxConcurrentMatches;
    }

    /**
     * Kiểm tra xem slot có trùng thời gian với các assignments đã có không
     * 
     * @param assignments Danh sách assignments đã xếp
     * @param slotStart   Thời gian bắt đầu slot
     * @param slotEnd     Thời gian kết thúc slot
     * @return true nếu có trùng
     */
    private boolean hasOverlap(List<SlotAssignment> assignments, LocalDateTime slotStart, LocalDateTime slotEnd) {
        if (assignments == null) {
            return false;
        }
        return assignments.stream()
                .anyMatch(a -> slotStart.isBefore(a.end()) && slotEnd.isAfter(a.start()));
    }

    /**
     * Tính tổng điểm số của toàn bộ lịch đã xếp
     * 
     * Hiện tại chỉ tính toán cơ bản, có thể mở rộng để tính các metrics khác
     * 
     * @param schedule   Danh sách matches đã được xếp lịch
     * @param matches    Danh sách tất cả matches
     * @param ruleConfig Cấu hình quy tắc
     * @param venues     Danh sách venues
     * @return Tổng điểm số (càng thấp càng tốt)
     */
    private double calculateTotalScore(
            List<ScheduleMatchDTO> schedule,
            List<Match> matches,
            ScheduleRuleConfigDTO ruleConfig,
            List<Venue> venues) {

        if (schedule.isEmpty()) {
            return Double.MAX_VALUE;
        }

        double totalScore = 0.0;
        WeightConfig weights = ruleConfig.getWeights();
        if (weights == null) {
            return totalScore;
        }

        // Tracking thời gian trận cuối cùng của mỗi team (để tính các metrics sau này)
        Map<Long, LocalDateTime> teamLastMatchTime = new HashMap<>();

        for (ScheduleMatchDTO sched : schedule) {
            Match match = matches.stream()
                    .filter(m -> m.getId().equals(sched.getMatchId()))
                    .findFirst()
                    .orElse(null);

            if (match == null) {
                continue;
            }

            LocalDateTime matchStart = LocalDateTime.of(sched.getDate(), sched.getTime());
            LocalDateTime matchEnd = matchStart.plusMinutes(ruleConfig.getMatchDuration());

            Long teamAId = match.getTeamA() != null ? match.getTeamA().getId() : null;
            Long teamBId = match.getTeamB() != null ? match.getTeamB().getId() : null;

            if (teamAId != null) {
                teamLastMatchTime.put(teamAId, matchEnd);
            }
            if (teamBId != null) {
                teamLastMatchTime.put(teamBId, matchEnd);
            }
        }

        // TODO: Có thể thêm các tính toán điểm số khác ở đây
        return totalScore;
    }

    // ================== HELPER CLASSES ==================

    /**
     * TimeSlot: Đại diện cho một khoảng thời gian có thể xếp một trận đấu tại một
     * venue
     */
    private static class TimeSlot {
        final LocalDate date; // Ngày
        final LocalTime startTime; // Thời gian bắt đầu
        @SuppressWarnings("unused")
        final LocalTime endTime; // Thời gian kết thúc
        final Long venueId; // ID venue

        TimeSlot(LocalDate date, LocalTime startTime, LocalTime endTime, Long venueId) {
            this.date = date;
            this.startTime = startTime;
            this.endTime = endTime;
            this.venueId = venueId;
        }
    }

    /**
     * TimeSlotCandidate: TimeSlot kèm theo điểm số
     * Dùng để so sánh và chọn slot tốt nhất
     */
    private static class TimeSlotCandidate {
        final TimeSlot slot; // Slot
        final double score; // Điểm số (càng thấp càng tốt)

        TimeSlotCandidate(TimeSlot slot, double score) {
            this.slot = slot;
            this.score = score;
        }
    }

    /**
     * SlotAssignment: Đại diện cho một trận đấu đã được gán vào một slot
     * Dùng để tracking các assignments đã xếp
     */
    private static class SlotAssignment {
        private final LocalDateTime start; // Thời gian bắt đầu
        private final LocalDateTime end; // Thời gian kết thúc

        SlotAssignment(LocalDateTime start, LocalDateTime end) {
            this.start = start;
            this.end = end;
        }

        LocalDateTime start() {
            return start;
        }

        LocalDateTime end() {
            return end;
        }

    }
}
