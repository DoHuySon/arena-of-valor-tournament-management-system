package com.g96.base.service.Impl;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.referee.MatchRefereeAssignmentsRequest;
import com.g96.base.dto.referee.MatchRefereeDTO;
import com.g96.base.dto.tournament.referee.TournamentRefereeDTO;
import com.g96.base.enums.TournamentRefereeStatus;
import com.g96.base.model.Match;
import com.g96.base.model.MatchSchedule;
import com.g96.base.model.TournamentReferee;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.MatchScheduleRepository;
import com.g96.base.repository.TournamentRefereeRepository;
import com.g96.base.service.IMatchRefereeService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MatchRefereeService implements IMatchRefereeService {
    private final TournamentRefereeRepository tournamentRefereeRepository;
    private final MatchRepository matchRepository;
    private final MatchScheduleRepository matchScheduleRepository;

    @Override
    @Transactional(readOnly = true)
    public List<TournamentRefereeDTO> getTournamentReferees(Long tournamentId) {
        List<TournamentReferee> referees = tournamentRefereeRepository.findByTournamentId(tournamentId);
        if (referees.isEmpty()) {
            throw new RuntimeException("No referees found for tournament " + tournamentId);
        }
        return referees.stream()
                .filter(referee -> referee.getStatus() == TournamentRefereeStatus.ACTIVE)
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    private TournamentRefereeDTO convertToDTO(TournamentReferee referee) {
        return TournamentRefereeDTO.builder()
                .id(referee.getId())
                .userId(referee.getUser().getId())
                .email(referee.getUser().getEmail())
                .name(referee.getUser().getName())
                .phoneNumber(referee.getPhoneNumber())
                .status(referee.getStatus())
                .tournamentId(referee.getTournament().getId())
                .tournamentTitle(referee.getTournament().getTitle())
                .build();
    }

    public void updateMatchReferees(Long tournamentId, List<MatchRefereeDTO> referees) {
        List<TournamentReferee> tournamentReferees = tournamentRefereeRepository.findByTournamentId(tournamentId);
        if (tournamentReferees.isEmpty()) {
            throw new RuntimeException("No referees found for tournament " + tournamentId);
        }

        Map<Long, TournamentReferee> refereeById = tournamentReferees.stream()
                .collect(Collectors.toMap(TournamentReferee::getId, referee -> referee));

        for (MatchRefereeDTO matchReferee : referees) {
            Match match = matchRepository.findById(matchReferee.getMatchId())
                    .orElseThrow(() -> new RuntimeException("Match not found"));

            Long refereeId = matchReferee.getTournamentRefereeId();
            if (refereeId == null) {
                match.setReferee(null);
            } else {
                TournamentReferee referee = refereeById.get(refereeId);
                if (referee == null) {
                    throw new RuntimeException("Referee not found");
                }
                match.setReferee(referee);
            }

            matchRepository.save(match);
        }
    }

    @Override
    public List<MatchRefereeDTO> getMatchReferees(Long tournamentId) {
        List<Match> matches = matchRepository.findByBracketRound_Bracket_Tournament_Id(tournamentId);
        return matches.stream()
                .map(match -> {
                    TournamentReferee referee = match.getReferee();
                    return MatchRefereeDTO.builder()
                            .matchId(match.getId())
                            .tournamentRefereeId(referee != null ? referee.getId() : null)
                            .phoneNumber(referee != null ? referee.getPhoneNumber() : null)
                            .refereeName(referee != null ? referee.getUser().getName() : null)
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<MatchRefereeDTO> previewMatchReferees(Long tournamentId, MatchRefereeAssignmentsRequest request) {
        // Lấy danh sách active referees
        List<TournamentReferee> activeReferees = tournamentRefereeRepository.findByTournamentId(tournamentId)
                .stream()
                .filter(referee -> referee.getStatus() == TournamentRefereeStatus.ACTIVE)
                .collect(Collectors.toList());

        if (activeReferees.isEmpty()) {
            throw new RuntimeException("No active referees found for tournament " + tournamentId);
        }

        // Lấy tất cả MatchSchedule của tournament
        List<MatchSchedule> matchSchedules = matchScheduleRepository.findByTournamentId(tournamentId);

        if (matchSchedules.isEmpty()) {
            throw new RuntimeException("No match schedules found for tournament " + tournamentId);
        }

        // Lọc các match có đầy đủ thông tin schedule
        List<MatchSchedule> validSchedules = matchSchedules.stream()
                .filter(ms -> ms.getMatchDate() != null
                        && ms.getStartTime() != null
                        && ms.getLocation() != null
                        && !ms.getLocation().trim().isEmpty()
                        && ms.getMatch() != null)
                .collect(Collectors.toList());

        // Nhóm matches theo (date, time, location) - key để tối ưu phân bổ
        Map<String, List<MatchSchedule>> matchGroups = validSchedules.stream()
                .collect(Collectors.groupingBy(ms -> {
                    LocalDate date = ms.getMatchDate();
                    LocalTime time = ms.getStartTime();
                    String location = ms.getLocation() != null ? ms.getLocation().trim() : "";
                    return date.toString() + "|" + time.toString() + "|" + location;
                }));

        // Map để theo dõi số lượng match đã gán cho mỗi referee
        Map<Long, Integer> refereeMatchCount = new HashMap<>();
        activeReferees.forEach(ref -> refereeMatchCount.put(ref.getId(), 0));

        // Map để theo dõi các location mà mỗi referee đã được gán
        Map<Long, Map<String, Integer>> refereeLocationCount = new HashMap<>();
        activeReferees.forEach(ref -> refereeLocationCount.put(ref.getId(), new HashMap<>()));

        // Danh sách kết quả
        List<MatchRefereeDTO> assignments = new ArrayList<>();

        // Sắp xếp các nhóm theo thứ tự ưu tiên (nhóm có nhiều match hơn được xử lý
        // trước)
        List<Map.Entry<String, List<MatchSchedule>>> sortedGroups = matchGroups.entrySet().stream()
                .sorted(Comparator.comparing((Map.Entry<String, List<MatchSchedule>> e) -> e.getValue().size())
                        .reversed())
                .collect(Collectors.toList());

        // Phân bổ matches
        for (Map.Entry<String, List<MatchSchedule>> group : sortedGroups) {
            List<MatchSchedule> schedules = group.getValue();
            String[] keyParts = group.getKey().split("\\|");
            String location = keyParts.length > 2 ? keyParts[2] : "";

            // Với mỗi match trong nhóm, gán cho referee phù hợp nhất
            for (MatchSchedule schedule : schedules) {
                Match match = schedule.getMatch();
                if (match == null || match.getId() == null) {
                    continue;
                }

                // Tìm referee phù hợp nhất:
                // 1. Ưu tiên referee đã có match ở location này
                // 2. Nếu không có, chọn referee có ít match nhất
                TournamentReferee selectedReferee = activeReferees.stream()
                        .min(Comparator
                                .comparing((TournamentReferee r) -> {
                                    // Ưu tiên referee đã có match ở location này
                                    Map<String, Integer> locCount = refereeLocationCount.get(r.getId());
                                    return locCount.getOrDefault(location, 0) > 0 ? 0 : 1;
                                })
                                .thenComparing((TournamentReferee r) -> refereeMatchCount.get(r.getId())))
                        .orElse(activeReferees.get(0));

                // Cập nhật counters
                refereeMatchCount.put(selectedReferee.getId(),
                        refereeMatchCount.get(selectedReferee.getId()) + 1);

                Map<String, Integer> locCount = refereeLocationCount.get(selectedReferee.getId());
                locCount.put(location, locCount.getOrDefault(location, 0) + 1);

                // Tạo DTO
                assignments.add(MatchRefereeDTO.builder()
                        .matchId(match.getId())
                        .tournamentRefereeId(selectedReferee.getId())
                        .phoneNumber(selectedReferee.getPhoneNumber())
                        .refereeName(selectedReferee.getUser().getName())
                        .build());
            }
        }

        // Xử lý các match không có schedule hoặc schedule không đầy đủ
        // Lấy tất cả matches của tournament
        List<Match> allMatches = matchRepository.findByBracketRound_Bracket_Tournament_Id(tournamentId);
        Map<Long, MatchRefereeDTO> assignedMatchIds = assignments.stream()
                .collect(Collectors.toMap(MatchRefereeDTO::getMatchId, dto -> dto));

        // Phân bổ các match còn lại (không có schedule đầy đủ) một cách đều đặn
        List<Match> unassignedMatches = allMatches.stream()
                .filter(m -> m.getId() != null && !assignedMatchIds.containsKey(m.getId()))
                .collect(Collectors.toList());

        int refereeIndex = 0;
        for (Match match : unassignedMatches) {
            TournamentReferee referee = activeReferees.get(refereeIndex % activeReferees.size());
            assignments.add(MatchRefereeDTO.builder()
                    .matchId(match.getId())
                    .tournamentRefereeId(referee.getId())
                    .phoneNumber(referee.getPhoneNumber())
                    .refereeName(referee.getUser().getName())
                    .build());
            refereeIndex++;
        }

        return assignments;
    }
}
