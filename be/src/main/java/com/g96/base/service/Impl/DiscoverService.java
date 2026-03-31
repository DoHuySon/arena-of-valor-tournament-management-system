package com.g96.base.service.Impl;

import com.g96.base.dto.DiscoverLocationDTO;
import com.g96.base.dto.RecommendedTournamentDTO;
import com.g96.base.enums.TournamentStatus;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRule;
import com.g96.base.model.User;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IDiscoverService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.Period;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DiscoverService implements IDiscoverService {

    private final TournamentRepository tournamentRepository;
    private final UserRepository userRepository;
    private final TournamentRegistrationRepository registrationRepository;

    @Override
    public List<DiscoverLocationDTO> getDiscoverLocations() {
        // Lấy tất cả giải đấu UPCOMING hoặc REGISTRATION_OPEN
        List<Tournament> tournaments = tournamentRepository.findByStatusIn(
                Arrays.asList(TournamentStatus.UPCOMING, TournamentStatus.REGISTRATION_OPEN)
        );

        // Nhóm theo location và đếm số lượng
        Map<String, Long> locationCounts = tournaments.stream()
                .filter(t -> t.getCompetitionLocation() != null && !t.getCompetitionLocation().trim().isEmpty())
                .collect(Collectors.groupingBy(
                        Tournament::getCompetitionLocation,
                        Collectors.counting()
                ));

        // Convert sang DTO và sắp xếp theo count giảm dần
        return locationCounts.entrySet().stream()
                .map(entry -> DiscoverLocationDTO.builder()
                        .location(entry.getKey())
                        .tournamentCount(entry.getValue())
                        .build())
                .sorted((a, b) -> Long.compare(b.getTournamentCount(), a.getTournamentCount()))
                .collect(Collectors.toList());
    }

    @Override
    public List<RecommendedTournamentDTO> getRecommendationsForUser(Long userId, int limit) {
        // Lấy tất cả giải đấu UPCOMING hoặc REGISTRATION_OPEN
        List<Tournament> tournaments = tournamentRepository.findByStatusIn(
                Arrays.asList(TournamentStatus.UPCOMING, TournamentStatus.REGISTRATION_OPEN)
        );

        // Nếu chưa đăng nhập (userId == null), trả về tất cả giải đấu phổ biến (không filter)
        if (userId == null) {
            return tournaments.stream()
                    .limit(limit)
                    .map(t -> toRecommendedDTO(t, new ArrayList<>()))
                    .collect(Collectors.toList());
        }

        // Lấy thông tin user
        User user = userRepository.findById(userId)
                .orElse(null);

        // Nếu user không tồn tại (userId sai), trả về danh sách giải đấu phổ biến
        if (user == null) {
            return tournaments.stream()
                    .limit(limit)
                    .map(t -> toRecommendedDTO(t, new ArrayList<>()))
                    .collect(Collectors.toList());
        }

        // Tính tuổi user
        Integer userAge = calculateAge(user.getDateOfBirth());

        // Score và filter tournaments
        List<ScoredTournament> scoredTournaments = tournaments.stream()
                .map(tournament -> {
                    List<String> matchReasons = new ArrayList<>();
                    int score = 0;

                    // Kiểm tra rules của tournament
                    if (tournament.getRule() != null) {
                        for (TournamentRule rule : tournament.getRule()) {
                            String ruleKey = rule.getRuleKey().toLowerCase();
                            String ruleValue = rule.getValue();

                            // Check gender
                            if (ruleKey.equals("gender") && user.getGender() != null) {
                                if (ruleValue.equalsIgnoreCase(user.getGender().name())) {
                                    score += 10;
                                    matchReasons.add("matches_gender");
                                }
                            }

                            // Check age
                            if (userAge != null) {
                                if (ruleKey.equals("min_age")) {
                                    try {
                                        int minAge = Integer.parseInt(ruleValue);
                                        if (userAge >= minAge) {
                                            score += 5;
                                        } else {
                                            return null; // Không đủ tuổi
                                        }
                                    } catch (NumberFormatException ignored) {}
                                }

                                if (ruleKey.equals("max_age")) {
                                    try {
                                        int maxAge = Integer.parseInt(ruleValue);
                                        if (userAge <= maxAge) {
                                            score += 5;
                                            matchReasons.add("suitable_age");
                                        } else {
                                            return null; // Quá tuổi
                                        }
                                    } catch (NumberFormatException ignored) {}
                                }
                            }

                            // Check residence (location matching)
                            if (ruleKey.equals("residence") && tournament.getCompetitionLocation() != null) {
                                // Parse residence rule value (có thể là JSON array hoặc comma-separated)
                                if (ruleValue.contains(tournament.getCompetitionLocation())) {
                                    score += 8;
                                    matchReasons.add("nearby_location");
                                }
                            }
                        }
                    }

                    if (tournament.getCompetitionLocation() != null) {
                        score += 2; // Base score cho giải có location
                    }

                    // Bonus: Registration fee thấp hoặc free
                    if (tournament.getRegistrationFee() == null || tournament.getRegistrationFee() == 0) {
                        score += 3;
                    }

                    return new ScoredTournament(tournament, score, matchReasons);
                })
                .filter(Objects::nonNull) // Loại bỏ những giải không phù hợp
                .sorted((a, b) -> Integer.compare(b.score, a.score)) // Sắp xếp theo score giảm dần
                .limit(limit)
                .collect(Collectors.toList());

        return scoredTournaments.stream()
                .map(st -> toRecommendedDTO(st.tournament, st.matchReasons))
                .collect(Collectors.toList());
    }

    @Override
    public List<RecommendedTournamentDTO> getTournamentsByLocation(String location, int limit) {
        List<Tournament> tournaments = tournamentRepository.findByStatusInAndCompetitionLocationContaining(
                Arrays.asList(TournamentStatus.UPCOMING, TournamentStatus.REGISTRATION_OPEN),
                location
        );

        return tournaments.stream()
                .limit(limit)
                .map(t -> toRecommendedDTO(t, Arrays.asList("location_match")))
                .collect(Collectors.toList());
    }

    // Helper methods
    private Integer calculateAge(LocalDate dateOfBirth) {
        if (dateOfBirth == null) return null;
        return Period.between(dateOfBirth, LocalDate.now()).getYears();
    }

    private RecommendedTournamentDTO toRecommendedDTO(Tournament tournament, List<String> matchReasons) {
        // Đếm số đội đã đăng ký
        long registeredCount = registrationRepository.countByTournamentAndStatus(
                tournament,
                TournamentRegistration.RegistrationStatus.CONFIRMED
        );

        return RecommendedTournamentDTO.builder()
                .id(tournament.getId())
                .title(tournament.getTitle())
                .bannerUrl(tournament.getBannerUrl())
                .status(tournament.getStatus().name())
                .startDate(tournament.getRegistrationOpenDate().toString())
                .endDate(tournament.getEndDate().toString())
                .competitionLocation(tournament.getCompetitionLocation())
                .registrationFee(tournament.getRegistrationFee())
                .numberOfTeam(tournament.getNumberOfTeam())
                .registeredTeams((int) registeredCount)
                .matchReasons(matchReasons)
                .build();
    }

    // Inner class for scoring
    private static class ScoredTournament {
        Tournament tournament;
        int score;
        List<String> matchReasons;

        ScoredTournament(Tournament tournament, int score, List<String> matchReasons) {
            this.tournament = tournament;
            this.score = score;
            this.matchReasons = matchReasons;
        }
    }
}
