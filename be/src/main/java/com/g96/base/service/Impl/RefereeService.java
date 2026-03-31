package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.referee.MatchResultRequest;
import com.g96.base.dto.referee.MatchResultDTO;
import com.g96.base.dto.referee.MatchResultListDTO;
import com.g96.base.dto.referee.MemberCheckInDTO;
import com.g96.base.dto.referee.RefereeMatchDTO;
import com.g96.base.dto.referee.TeamCheckInDTO;
import com.g96.base.dto.referee.TeamRosterDTO;
import com.g96.base.enums.AuditAction;
import com.g96.base.enums.BracketStatus;
import com.g96.base.enums.CheckInStatus;
import com.g96.base.model.Ban;
import com.g96.base.model.Ban.BanStatus;
import com.g96.base.model.Bracket;
import com.g96.base.model.BracketRound;
import com.g96.base.model.BracketVersion;
import com.g96.base.model.Match;
import com.g96.base.model.MatchResult;
import com.g96.base.model.MatchSchedule;
import com.g96.base.model.Report;
import com.g96.base.model.TeamCheckIn;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentReferee;
import com.g96.base.model.TournamentRoster;
import com.g96.base.model.User;
import com.g96.base.repository.BanRepository;
import com.g96.base.repository.BracketRepository;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.MatchRelationRepository;
import com.g96.base.repository.MatchResultRepository;
import com.g96.base.repository.MatchScheduleRepository;
import com.g96.base.repository.ReportRepository;
import com.g96.base.repository.TeamCheckInRepository;
import com.g96.base.repository.TournamentRefereeRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IMatchWebSocketService;
import com.g96.base.service.IMatchAuditLogService;
import com.g96.base.service.IRefereeService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RefereeService implements IRefereeService {

    private final MatchScheduleRepository matchScheduleRepository;
    private final MatchRepository matchRepository;
    private final MatchRelationRepository matchRelationRepository;
    private final MatchResultRepository matchResultRepository;
    private final TournamentRosterRepository rosterRepository;
    private final BanRepository banRepository;
    private final BracketRepository bracketRepository;
    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final TournamentRegistrationRepository registrationRepository;
    private final TournamentRefereeRepository tournamentRefereeRepository;
    private final TeamCheckInRepository teamCheckInRepository;
    private final TeamCheckInRepository checkInRepository;
    private final IMatchWebSocketService matchWebSocketService;
    private final IMatchAuditLogService auditLogService;

    @Override
    @Transactional(readOnly = true)
    public List<RefereeMatchDTO> getMyMatches(Long refereeId) {
        try {
            System.out.println("DEBUG: getMyMatches called with refereeId=" + refereeId);

            // Query directly from matches table by referee_id
            List<Match> matches = matchRepository.findAllMatchesByTournamentRefereeId(refereeId);
            System.out.println("DEBUG: Found " + matches.size() + " matches");

            // Filter matches where bracket.scheduleVersionId != null AND bracket.status =
            // LOCKED
            List<Match> validMatches = matches.stream()
                    .filter(match -> {
                        try {
                            BracketRound bracketRound = match.getBracketRound();
                            if (bracketRound == null)
                                return false;

                            BracketVersion bracketVersion = bracketRound.getBracketVersion();
                            if (bracketVersion == null)
                                return false;

                            Bracket bracket = bracketVersion.getBracket();
                            if (bracket == null)
                                return false;

                            Long tournamentId = bracket.getTournament().getId();
                            Bracket currentBracket = bracketRepository.findByTournament_Id(tournamentId);
                            if (currentBracket == null) {
                                System.out.println("DEBUG: No bracket found for tournament " + tournamentId);
                                return false;
                            }

                            boolean isValid = currentBracket.getScheduleVersionId() != null
                                    && currentBracket.getStatus() == BracketStatus.LOCKED;
                            System.out.println("DEBUG: Match " + match.getId() + " - Tournament " + tournamentId
                                    + " bracket status: " + currentBracket.getStatus() + ", valid: " + isValid);
                            return isValid;
                        } catch (Exception e) {
                            System.out.println("DEBUG: Error checking bracket status for match " + match.getId() + ": "
                                    + e.getMessage());
                            return false;
                        }
                    })
                    .collect(Collectors.toList());

            System.out.println("DEBUG: After bracket validation, " + validMatches.size() + " valid matches");

            return validMatches.stream().map(match -> {
                try {
                    System.out.println("DEBUG: Processing match ID=" + match.getId());

                    // Access nested entities safely with null checks
                    BracketRound bracketRound = match.getBracketRound();
                    if (bracketRound == null) {
                        System.out.println("ERROR: BracketRound is null for match " + match.getId());
                        return null;
                    }

                    BracketVersion bracketVersion = bracketRound.getBracketVersion();
                    if (bracketVersion == null) {
                        System.out.println("ERROR: BracketVersion is null for bracketRound " + bracketRound.getId());
                        return null;
                    }

                    Bracket bracket = bracketVersion.getBracket();
                    if (bracket == null) {
                        System.out.println("ERROR: Bracket is null for bracketVersion " + bracketVersion.getId());
                        return null;
                    }

                    Tournament tournament = bracket.getTournament();
                    if (tournament == null) {
                        System.out.println("ERROR: Tournament is null for bracket " + bracket.getId());
                        return null;
                    }

                    // Lấy currentBracket từ tournament để có scheduleVersionId chính xác (published
                    // version)
                    Long tournamentId = tournament.getId();
                    Bracket currentBracket = bracketRepository.findByTournament_Id(tournamentId);
                    if (currentBracket == null) {
                        System.out.println("ERROR: Current bracket not found for tournament " + tournamentId);
                        return null;
                    }

                    // Get schedule info from PUBLISHED schedule version
                    MatchSchedule schedule = null;
                    try {
                        Long publishedScheduleVersionId = currentBracket.getScheduleVersionId();
                        if (publishedScheduleVersionId != null) {
                            schedule = matchScheduleRepository
                                    .findByMatch_IdAndScheduleVersion_Id(match.getId(), publishedScheduleVersionId)
                                    .orElse(null);
                        }
                    } catch (Exception e) {
                        System.out.println("DEBUG: No schedule for match " + match.getId() + ": " + e.getMessage());
                    }

                    System.out.println("DEBUG: Tournament: " + tournament.getTitle());

                    // Lấy score từ bảng matches
                    Integer scoreA = match.getScoreTeamA();
                    Integer scoreB = match.getScoreTeamB();

                    // Check check-in status cho cả 2 đội
                    Boolean teamACheckedIn = false;
                    Boolean teamBCheckedIn = false;
                    String teamACheckInStatus = null;
                    String teamBCheckInStatus = null;

                    if (match.getTeamA() != null) {
                        Optional<TeamCheckIn> teamACheckIn = teamCheckInRepository
                                .findByRegistrationId(match.getTeamA().getId());
                        if (teamACheckIn.isPresent()) {
                            teamACheckedIn = CheckInStatus.CHECKED_IN.equals(teamACheckIn.get().getCheckInStatus());
                            teamACheckInStatus = teamACheckIn.get().getCheckInStatus().name();
                        }
                    }

                    if (match.getTeamB() != null) {
                        Optional<TeamCheckIn> teamBCheckIn = teamCheckInRepository
                                .findByRegistrationId(match.getTeamB().getId());
                        if (teamBCheckIn.isPresent()) {
                            teamBCheckedIn = CheckInStatus.CHECKED_IN.equals(teamBCheckIn.get().getCheckInStatus());
                            teamBCheckInStatus = teamBCheckIn.get().getCheckInStatus().name();
                        }
                    }

                    return RefereeMatchDTO.builder()
                            .matchId(match.getId())
                            .scheduleId(schedule != null ? schedule.getId() : null)
                            .tournamentTitle(tournament.getTitle())
                            .teamAName(match.getTeamA() != null ? match.getTeamA().getTeamName() : "TBD")
                            .teamBName(match.getTeamB() != null ? match.getTeamB().getTeamName() : "TBD")
                            .teamAId(match.getTeamA() != null ? match.getTeamA().getTeam().getId() : null)
                            .teamBId(match.getTeamB() != null ? match.getTeamB().getTeam().getId() : null)
                            .teamARegistrationId(match.getTeamA() != null ? match.getTeamA().getId() : null)
                            .teamBRegistrationId(match.getTeamB() != null ? match.getTeamB().getId() : null)
                            .teamALogo(match.getTeamA() != null ? match.getTeamA().getTeamLogoUrl() : null)
                            .teamBLogo(match.getTeamB() != null ? match.getTeamB().getTeamLogoUrl() : null)
                            .matchDate(schedule != null ? schedule.getMatchDate() : null)
                            .startTime(schedule != null ? schedule.getStartTime() : null)
                            .endTime(schedule != null ? schedule.getEndTime() : null)
                            .venueName(schedule != null && schedule.getVenue() != null ? schedule.getVenue().getName()
                                    : null)
                            .matchStatus(match.getStatus())
                            .scheduleStatus(schedule != null ? schedule.getStatus() : null)
                            .roundNumber(bracketRound.getRoundNumber())
                            .roundName(bracketRound.getName())
                            .bracketRoundId(bracketRound.getId())
                            .winnerId(match.getWinner() != null ? match.getWinner().getId() : null)
                            .winnerName(match.getWinner() != null ? match.getWinner().getTeamName() : null)
                            .scoreA(scoreA)
                            .scoreB(scoreB)
                            .isBye(match.isBye())
                            .teamACheckedIn(teamACheckedIn)
                            .teamBCheckedIn(teamBCheckedIn)
                            .teamACheckInStatus(teamACheckInStatus)
                            .teamBCheckInStatus(teamBCheckInStatus)
                            .build();
                } catch (Exception e) {
                    System.err.println("ERROR processing match ID=" + match.getId() + ": " + e.getMessage());
                    e.printStackTrace();
                    return null; // Return null instead of throwing exception
                }
            }).filter(dto -> dto != null).collect(Collectors.toList()); // Filter out nulls
        } catch (Exception e) {
            System.err.println("ERROR in getMyMatches: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Error getting matches: " + e.getMessage(), e);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<RefereeMatchDTO> getMyMatchesFromMultipleTournaments(List<TournamentReferee> tournamentReferees) {
        return tournamentReferees.stream()
                .flatMap(tr -> getMyMatches(tr.getId()).stream())
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void startMatch(Long matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy trận đấu"));

        // Validate: Cả 2 đội phải đã check-in
        if (match.getTeamA() != null) {
            Optional<TeamCheckIn> teamACheckIn = teamCheckInRepository.findByRegistrationId(match.getTeamA().getId());
            if (teamACheckIn.isEmpty() || !CheckInStatus.CHECKED_IN.equals(teamACheckIn.get().getCheckInStatus())) {
                throw new RuntimeException("Đội " + match.getTeamA().getTeamName() + " chưa check-in");
            }
        }

        if (match.getTeamB() != null) {
            Optional<TeamCheckIn> teamBCheckIn = teamCheckInRepository.findByRegistrationId(match.getTeamB().getId());
            if (teamBCheckIn.isEmpty() || !CheckInStatus.CHECKED_IN.equals(teamBCheckIn.get().getCheckInStatus())) {
                throw new RuntimeException("Đội " + match.getTeamB().getTeamName() + " chưa check-in");
            }
        }

        // Change status to running
        match.setStatus(com.g96.base.enums.MatchStatus.running);
        matchRepository.save(match);

        // Update actualStartTime in MatchSchedule - from PUBLISHED schedule version
        try {
            // Lấy currentBracket để có scheduleVersionId chính xác (published version)
            BracketRound bracketRound = match.getBracketRound();
            if (bracketRound != null) {
                BracketVersion bracketVersion = bracketRound.getBracketVersion();
                if (bracketVersion != null) {
                    Bracket bracket = bracketVersion.getBracket();
                    if (bracket != null) {
                        Tournament tournament = bracket.getTournament();
                        if (tournament != null) {
                            Long tournamentId = tournament.getId();
                            Bracket currentBracket = bracketRepository.findByTournament_Id(tournamentId);

                            if (currentBracket != null && currentBracket.getScheduleVersionId() != null) {
                                // Lấy schedule từ published schedule version
                                matchScheduleRepository
                                        .findByMatch_IdAndScheduleVersion_Id(matchId,
                                                currentBracket.getScheduleVersionId())
                                        .ifPresent(schedule -> {
                                            schedule.setActualStartTime(LocalDateTime.now());
                                            matchScheduleRepository.save(schedule);
                                        });
                            } else {
                                // Fallback: nếu không có published version, dùng cách cũ
                                matchScheduleRepository.findByMatch_Id(matchId).ifPresent(schedule -> {
                                    schedule.setActualStartTime(LocalDateTime.now());
                                    matchScheduleRepository.save(schedule);
                                });
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("WARNING: Failed to update schedule actualStartTime: " + e.getMessage());
            // Fallback: nếu có lỗi, thử cách cũ
            matchScheduleRepository.findByMatch_Id(matchId).ifPresent(schedule -> {
                schedule.setActualStartTime(LocalDateTime.now());
                matchScheduleRepository.save(schedule);
            });
        }

        // Create audit log for match start
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            User currentUser = userRepository.findByEmail(email);

            if (currentUser != null) {
                String description = String.format("Bắt đầu trận đấu: %s vs %s",
                        match.getTeamA() != null ? match.getTeamA().getTeamName() : "TBD",
                        match.getTeamB() != null ? match.getTeamB().getTeamName() : "TBD");

                auditLogService.createLog(
                        matchId,
                        currentUser,
                        AuditAction.MATCH_START,
                        description,
                        "Trọng tài bắt đầu trận đấu",
                        null);
                System.out.println("DEBUG: Audit log created for match start");
            }
        } catch (Exception auditError) {
            System.err.println("WARNING: Failed to create audit log for match start: " + auditError.getMessage());
            // Don't fail the whole operation if audit log fails
        }

        System.out.println("Match " + matchId + " started at " + LocalDateTime.now());
    }

    @Override
    @Transactional
    public void finishMatch(com.g96.base.dto.referee.FinishMatchRequest request) {
        try {
            System.out.println("DEBUG: finishMatch called for matchId=" + request.getMatchId());
            System.out.println("DEBUG: winnerId=" + request.getWinnerId() + ", finishType=" + request.getFinishType());
            System.out.println("DEBUG: scoreA=" + request.getScoreA() + ", scoreB=" + request.getScoreB());

            Match match = matchRepository.findById(request.getMatchId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy trận đấu"));

            System.out.println("DEBUG: Match found, current status: " + match.getStatus());

            // Check if any team is disqualified
            TeamCheckIn teamACheckIn = match.getTeamA() != null
                    ? checkInRepository.findByRegistrationId(match.getTeamA().getId()).orElse(null)
                    : null;
            TeamCheckIn teamBCheckIn = match.getTeamB() != null
                    ? checkInRepository.findByRegistrationId(match.getTeamB().getId()).orElse(null)
                    : null;

            boolean teamADisqualified = teamACheckIn != null
                    && teamACheckIn.getCheckInStatus() == CheckInStatus.DISQUALIFIED;
            boolean teamBDisqualified = teamBCheckIn != null
                    && teamBCheckIn.getCheckInStatus() == CheckInStatus.DISQUALIFIED;
            boolean anyTeamDisqualified = teamADisqualified || teamBDisqualified;

            // Validate: Match phải đang running HOẶC có team bị disqualified
            if (match.getStatus() != com.g96.base.enums.MatchStatus.running && !anyTeamDisqualified) {
                throw new RuntimeException("Trận đấu chưa được bắt đầu");
            }

            // Validate winner
            if (request.getWinnerId() != null && request.getWinnerId() > 0) {
                System.out.println("DEBUG: Looking up winner with ID: " + request.getWinnerId());
                TournamentRegistration winner = registrationRepository.findById(request.getWinnerId())
                        .orElseThrow(() -> new RuntimeException("Không tìm thấy đội thắng"));
                match.setWinner(winner);
                System.out.println("DEBUG: Winner set: " + winner.getTeamName());
            }

            // Update scores if provided
            if (request.getScoreA() != null) {
                match.setScoreTeamA(request.getScoreA());
                System.out.println("DEBUG: Score A set: " + request.getScoreA());
            }
            if (request.getScoreB() != null) {
                match.setScoreTeamB(request.getScoreB());
                System.out.println("DEBUG: Score B set: " + request.getScoreB());
            }

            // Set finish type (default to NORMAL if not provided)
            match.setFinishType(request.getFinishType() != null ? request.getFinishType()
                    : com.g96.base.enums.MatchFinishType.NORMAL);
            System.out.println("DEBUG: Finish type set: " + match.getFinishType());

            // Change status to finished
            match.setStatus(com.g96.base.enums.MatchStatus.finished);
            System.out.println("DEBUG: About to save match with status FINISHED");

            matchRepository.save(match);
            System.out.println("DEBUG: Match saved successfully");

            // Update actualEndTime in MatchSchedule - from PUBLISHED schedule version
            try {
                // Lấy currentBracket để có scheduleVersionId chính xác (published version)
                BracketRound bracketRound = match.getBracketRound();
                if (bracketRound != null) {
                    BracketVersion bracketVersion = bracketRound.getBracketVersion();
                    if (bracketVersion != null) {
                        Bracket bracket = bracketVersion.getBracket();
                        if (bracket != null) {
                            Tournament tournament = bracket.getTournament();
                            if (tournament != null) {
                                Long tournamentId = tournament.getId();
                                Bracket currentBracket = bracketRepository.findByTournament_Id(tournamentId);

                                if (currentBracket != null && currentBracket.getScheduleVersionId() != null) {
                                    // Lấy schedule từ published schedule version
                                    matchScheduleRepository
                                            .findByMatch_IdAndScheduleVersion_Id(request.getMatchId(),
                                                    currentBracket.getScheduleVersionId())
                                            .ifPresent(schedule -> {
                                                schedule.setActualEndTime(LocalDateTime.now());
                                                matchScheduleRepository.save(schedule);
                                                System.out.println("DEBUG: Schedule actualEndTime updated");
                                            });
                                } else {
                                    // Fallback: nếu không có published version, dùng cách cũ
                                    matchScheduleRepository.findByMatch_Id(request.getMatchId()).ifPresent(schedule -> {
                                        schedule.setActualEndTime(LocalDateTime.now());
                                        matchScheduleRepository.save(schedule);
                                        System.out.println("DEBUG: Schedule actualEndTime updated");
                                    });
                                }
                            }
                        }
                    }
                }
            } catch (Exception e) {
                System.err.println("WARNING: Failed to update schedule actualEndTime: " + e.getMessage());
                // Fallback: nếu có lỗi, thử cách cũ
                matchScheduleRepository.findByMatch_Id(request.getMatchId()).ifPresent(schedule -> {
                    schedule.setActualEndTime(LocalDateTime.now());
                    matchScheduleRepository.save(schedule);
                    System.out.println("DEBUG: Schedule actualEndTime updated");
                });
            }

            // Auto-advance winner to next match if exists
            if (match.getWinner() != null) {
                try {
                    // Find parent matches where current match is the CHILD
                    // (because relations are: earlier match (child) -> later match (parent))
                    List<com.g96.base.model.MatchRelation> parentRelations = matchRelationRepository
                            .findByChildMatch_Id(match.getId());

                    System.out.println(
                            "DEBUG: Found " + parentRelations.size() + " parent relations for match " + match.getId());

                    if (!parentRelations.isEmpty()) {
                        com.g96.base.model.MatchRelation relation = parentRelations.get(0);
                        // Get the PARENT match (next round match)
                        Match nextMatch = matchRepository.findById(relation.getParentMatch().getId())
                                .orElseThrow(() -> new RuntimeException("Next match not found"));

                        com.g96.base.enums.ChildPosition position = relation.getChildPosition();

                        System.out.println("DEBUG: Next match ID: " + nextMatch.getId() + ", Position: " + position);
                        System.out.println("DEBUG: Current teamA: "
                                + (nextMatch.getTeamA() != null ? nextMatch.getTeamA().getTeamName() : "null"));
                        System.out.println("DEBUG: Current teamB: "
                                + (nextMatch.getTeamB() != null ? nextMatch.getTeamB().getTeamName() : "null"));

                        // Advance winner to appropriate position in next match
                        if (position == com.g96.base.enums.ChildPosition.LEFT) {
                            nextMatch.setTeamA(match.getWinner());
                            System.out.println("DEBUG: Advanced winner " + match.getWinner().getTeamName()
                                    + " to Team A of match " + nextMatch.getId());
                        } else if (position == com.g96.base.enums.ChildPosition.RIGHT) {
                            nextMatch.setTeamB(match.getWinner());
                            System.out.println("DEBUG: Advanced winner " + match.getWinner().getTeamName()
                                    + " to Team B of match " + nextMatch.getId());
                        }

                        // Kiểm tra trận cha: nếu đủ 2 team thì đổi status thành pending
                        // Nếu chỉ có 1 team thì giữ nguyên status
                        boolean hasTeamA = nextMatch.getTeamA() != null;
                        boolean hasTeamB = nextMatch.getTeamB() != null;

                        if (hasTeamA && hasTeamB) {
                            // Trận cha đã đủ 2 team → đổi status thành pending
                            nextMatch.setStatus(com.g96.base.enums.MatchStatus.pending);
                            System.out.println("DEBUG: Parent match " + nextMatch.getId()
                                    + " now has both teams, status changed to PENDING");
                        } else {
                            // Chỉ có 1 team → giữ nguyên status (không đổi)
                            System.out.println("DEBUG: Parent match " + nextMatch.getId()
                                    + " has only 1 team, keeping current status: " + nextMatch.getStatus());
                        }

                        matchRepository.save(nextMatch);
                        matchRepository.flush();
                        System.out.println("DEBUG: Next match updated and flushed successfully");

                        // Create audit log for auto advance
                        try {
                            String email = SecurityContextHolder.getContext().getAuthentication().getName();
                            User currentUser = userRepository.findByEmail(email);

                            if (currentUser != null) {
                                String advanceDescription = String.format(
                                        "Tự động đưa đội thắng lên vòng tiếp theo: %s vào vị trí %s của trận đấu #%d",
                                        match.getWinner().getTeamName(),
                                        position == com.g96.base.enums.ChildPosition.LEFT ? "Team A" : "Team B",
                                        nextMatch.getId());

                                auditLogService.createLog(
                                        nextMatch.getId(),
                                        currentUser,
                                        AuditAction.AUTO_ADVANCE,
                                        advanceDescription,
                                        String.format("Auto-advance từ trận đấu #%d", match.getId()),
                                        null);
                                System.out.println("DEBUG: Audit log created for auto advance");
                            }
                        } catch (Exception auditError) {
                            System.err.println(
                                    "WARNING: Failed to create audit log for auto advance: " + auditError.getMessage());
                            // Don't fail the whole operation if audit log fails
                        }

                        // Broadcast update for next match
                        try {
                            Long tournamentId = nextMatch.getBracketRound().getBracketVersion().getBracket()
                                    .getTournament().getId();
                            matchWebSocketService.broadcastMatchUpdate(tournamentId, nextMatch);
                            System.out.println("DEBUG: Broadcasted update for tournament " + tournamentId);
                        } catch (Exception wsError) {
                            System.err.println("WARNING: Failed to broadcast match update: " + wsError.getMessage());
                        }
                    } else {
                        System.out.println("DEBUG: No next match found (this might be the final match)");
                    }
                } catch (Exception e) {
                    System.err.println("WARNING: Failed to auto-advance winner: " + e.getMessage());
                    e.printStackTrace();
                    // Don't fail the whole operation if auto-advance fails
                }
            }

            // Create audit log with appropriate reason based on finish type
            String auditDescription;
            String auditReason = null;

            if (match.getFinishType() == com.g96.base.enums.MatchFinishType.DOUBLE_FORFEIT) {
                auditDescription = "Kết thúc trận đấu - Cả 2 đội bỏ giải";
                auditReason = "Cả 2 đội đã bị loại do không check-in hoặc bị disqualified. Tỉ số ghi nhận: 0-0.";
            } else if (match.getFinishType() == com.g96.base.enums.MatchFinishType.KNOCKOUT) {
                String winnerName = match.getWinner() != null ? match.getWinner().getTeamName() : "N/A";
                String loserName = "";

                if (teamADisqualified && !teamBDisqualified) {
                    loserName = match.getTeamA() != null ? match.getTeamA().getTeamName() : "N/A";
                } else if (teamBDisqualified && !teamADisqualified) {
                    loserName = match.getTeamB() != null ? match.getTeamB().getTeamName() : "N/A";
                }

                auditDescription = "Kết thúc trận đấu - Thắng do đối thủ bỏ giải";
                auditReason = String.format("Đội '%s' thắng do đội '%s' bị loại/không check-in. Tỉ số ghi nhận: %d-%d.",
                        winnerName, loserName,
                        request.getScoreA() != null ? request.getScoreA() : 0,
                        request.getScoreB() != null ? request.getScoreB() : 0);
            } else {
                // NORMAL finish
                String winnerName = match.getWinner() != null ? match.getWinner().getTeamName() : "N/A";
                auditDescription = "Kết thúc trận đấu - Kết thúc bình thường";
                auditReason = String.format("Trận đấu kết thúc bình thường. Đội thắng: '%s'. Tỉ số: %d-%d.",
                        winnerName,
                        request.getScoreA() != null ? request.getScoreA() : 0,
                        request.getScoreB() != null ? request.getScoreB() : 0);
            }

            // Get current user (referee) from security context
            try {
                String email = SecurityContextHolder.getContext().getAuthentication().getName();
                User currentUser = userRepository.findByEmail(email);

                if (currentUser != null) {
                    auditLogService.createLog(
                            request.getMatchId(),
                            currentUser,
                            com.g96.base.enums.AuditAction.MATCH_FINISH,
                            auditDescription,
                            auditReason,
                            null);
                    System.out.println("DEBUG: Audit log created for match finish");
                }
            } catch (Exception auditError) {
                System.err.println("WARNING: Failed to create audit log: " + auditError.getMessage());
                // Don't fail the whole operation if audit log fails
            }

            System.out.println("Match " + request.getMatchId() + " finished at " + LocalDateTime.now() + " with type: "
                    + match.getFinishType());
        } catch (Exception e) {
            System.err.println("ERROR in finishMatch: " + e.getClass().getName() + " - " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Error finishing match: " + e.getMessage(), e);
        }
    }

    @Override
    @Transactional
    public void updateMatchResult(MatchResultRequest request) {
        Match match = matchRepository.findById(request.getMatchId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy trận đấu"));

        // Validate: Match phải đang running mới được update
        if (match.getStatus() != com.g96.base.enums.MatchStatus.running) {
            throw new RuntimeException("Chỉ có thể cập nhật kết quả khi trận đấu đang diễn ra");
        }

        // Cập nhật điểm số vào bảng matches
        match.setScoreTeamA(request.getScoreA());
        match.setScoreTeamB(request.getScoreB());
        matchRepository.save(match);

        Long tournamentId = match.getBracketRound().getBracketVersion().getBracket().getTournament().getId();
        matchWebSocketService.broadcastMatchUpdate(tournamentId, match);
    }

    @Override
    @Transactional
    public void saveMatchResult(MatchResultDTO request, Long refereeId) {
        try {
            Match match = matchRepository.findById(request.getMatchId())
                    .orElseThrow(() -> new RuntimeException("Match not found"));

            TournamentReferee referee = null;
            if (refereeId != null) {
                referee = tournamentRefereeRepository.findById(refereeId)
                        .orElseThrow(() -> new RuntimeException("Referee not found"));
            }

            // Lấy tất cả kết quả hiện tại để tìm gameNumber lớn nhất
            List<MatchResult> existingResults = matchResultRepository
                    .findAllByMatch_IdOrderByGameNumberAsc(request.getMatchId());

            for (MatchResult er : existingResults) {
                System.out.println("  - Existing game: id=" + er.getId() + ", gameNumber=" + er.getGameNumber());
            }

            int nextGameNumber = 1; // Mặc định trận 1
            if (!existingResults.isEmpty()) {
                // Tìm gameNumber lớn nhất và +1
                nextGameNumber = existingResults.stream()
                        .mapToInt(MatchResult::getGameNumber)
                        .max()
                        .orElse(0) + 1;
            }

            // Tạo mới MatchResult cho trận mới
            MatchResult matchResult = MatchResult.builder()
                    .match(match)
                    .gameNumber(nextGameNumber)
                    .createdAt(LocalDateTime.now())
                    .build();

            // Cập nhật thông tin
            if (request.getResultImageUrl() != null) {
                matchResult.setResultImageUrl(request.getResultImageUrl());
                System.out.println("Set imageUrl: " + request.getResultImageUrl());
            }
            if (request.getRefereeNote() != null) {
                matchResult.setRefereeNote(request.getRefereeNote());
                System.out.println("Set note: " + request.getRefereeNote());
            }
            matchResult.setSubmittedBy(referee);
            matchResult.setSubmittedAt(LocalDateTime.now());
            matchResult.setUpdatedAt(LocalDateTime.now());

            Match matchWithTournament = matchRepository.findByIdWithDetails(match.getId())
                    .orElseThrow(() -> new RuntimeException("Match not found after save"));
            Long tournamentId = matchWithTournament.getBracketRound().getBracketVersion().getBracket().getTournament()
                    .getId();
            matchWebSocketService.broadcastMatchUpdate(tournamentId, matchWithTournament);

            MatchResult saved = matchResultRepository.save(matchResult);

            try {
                if (referee != null) {
                    Long refereeUserId = referee.getUser().getId();
                    String description = String.format("Nộp kết quả game %d", nextGameNumber);
                    auditLogService.createLog(match.getId(), refereeUserId, AuditAction.SCORE_UPDATE,
                            description, request.getRefereeNote());
                } else {
                    String description = String.format("Nộp kết quả game %d (bởi Tournament Leader)", nextGameNumber);
                    auditLogService.createLog(match.getId(), AuditAction.SCORE_UPDATE,
                            description, request.getRefereeNote());
                }
            } catch (Exception e) {
                System.err.println("Failed to create audit log for result submission: " + e.getMessage());
            }

            System.out.println("====== END saveMatchResult ======");
        } catch (Exception e) {
            System.err.println("ERROR in saveMatchResult: " + e.getClass().getName());
            System.err.println("Error message: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Failed to save match result: " + e.getMessage(), e);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<MatchResultListDTO> getMatchResults(Long matchId) {
        List<MatchResult> results = matchResultRepository.findAllByMatch_IdOrderByGameNumberAsc(matchId);

        return results.stream()
                .map(result -> {
                    // Parse resultImageUrl - could be single URL or JSON array
                    List<String> imageUrls = new java.util.ArrayList<>();
                    String imageUrl = result.getResultImageUrl();

                    if (imageUrl != null && !imageUrl.isEmpty()) {
                        if (imageUrl.startsWith("[") && imageUrl.endsWith("]")) {
                            // JSON array format
                            try {
                                String content = imageUrl.substring(1, imageUrl.length() - 1);
                                if (!content.isEmpty()) {
                                    String[] urls = content.split(",");
                                    for (String url : urls) {
                                        String cleanUrl = url.trim().replace("\"", "");
                                        if (!cleanUrl.isEmpty()) {
                                            imageUrls.add(cleanUrl);
                                        }
                                    }
                                }
                            } catch (Exception e) {
                                System.err.println("Failed to parse image URLs: " + e.getMessage());
                                imageUrls.add(imageUrl); // Fallback to original
                            }
                        } else {
                            // Single URL
                            imageUrls.add(imageUrl);
                        }
                    }

                    return MatchResultListDTO.builder()
                            .id(result.getId())
                            .gameNumber(result.getGameNumber())
                            .resultImageUrl(imageUrls.isEmpty() ? null : imageUrls.get(0))
                            .resultImageUrls(imageUrls.isEmpty() ? null : imageUrls)
                            .refereeNote(result.getRefereeNote())
                            .submittedAt(result.getSubmittedAt())
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TeamRosterDTO> getTeamRoster(Long tournamentRegistrationId) {
        List<TournamentRoster> rosters = rosterRepository.findByTournamentRegistrationId(tournamentRegistrationId);

        return rosters.stream().map(roster -> {
            User user = roster.getUser();

            // Get ban info from Ban entity
            String banReason = null;
            String banStartDate = null;
            String banEndDate = null;
            String banDuration = null;
            boolean isBanned = false;
            BanStatus banStatus = null;

            // Find the most recent ban for this user (check ACTIVE -> EXPIRED -> REVOKED)
            // Use method with JOIN FETCH to avoid lazy loading issues
            List<Ban> userBans = banRepository.findByUserAndStatusWithReport(user, BanStatus.ACTIVE);
            if (userBans.isEmpty()) {
                userBans = banRepository.findByUserAndStatusWithReport(user, BanStatus.EXPIRED);
            }
            if (userBans.isEmpty()) {
                userBans = banRepository.findByUserAndStatusWithReport(user, BanStatus.REVOKED);
            }

            if (!userBans.isEmpty()) {
                Ban ban = userBans.get(0);
                banStatus = ban.getStatus();

                if (ban.getStatus() == BanStatus.ACTIVE) {
                    isBanned = true;
                }

                // Get ban reason from the related report (with null safety)
                try {
                    if (ban.getReport() != null) {
                        banReason = ban.getReport().getReason();
                    }
                } catch (Exception e) {
                    // Ignore lazy loading or null reference errors
                    System.err.println("Could not load report for ban: " + e.getMessage());
                    banReason = null;
                }

                banStartDate = ban.getCreatedDate() != null ? ban.getCreatedDate().toString() : null;
                banEndDate = ban.getExpireDate() != null ? ban.getExpireDate().toString() : null;
                banDuration = ban.getBanDurationText();
            }

            return TeamRosterDTO.builder()
                    .rosterId(roster.getId())
                    .userId(user.getId())
                    .realName(roster.getRealName())
                    .inGameName(roster.getInGameName())
                    .gameId(roster.getGameId())
                    .position(roster.getPosition())
                    .role(roster.getRole())
                    .userAvatar(user.getAvatarUrl())
                    .isBanned(isBanned)
                    .banStatus(banStatus)
                    .banReason(banReason)
                    .banStartDate(banStartDate)
                    .banEndDate(banEndDate)
                    .banDuration(banDuration)
                    .identityCardFrontImage(user.getIdentityCardFrontImage())
                    .identityCardBackImage(user.getIdentityCardBackImage())
                    .studentCardImage(user.getStudentCardImage())
                    .build();
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TeamCheckInDTO> getTeamsForCheckIn(Long refereeId) {
        System.out.println("DEBUG: getTeamsForCheckIn called with refereeId=" + refereeId);

        // Get tournament_referee records for this referee using TournamentReferee ID
        TournamentReferee tournamentReferee = tournamentRefereeRepository.findById(refereeId)
                .orElseThrow(() -> new RuntimeException("Tournament referee assignment not found"));

        List<TournamentReferee> tournamentReferees = List.of(tournamentReferee);
        System.out.println(
                "DEBUG: Found " + tournamentReferees.size() + " tournament assignments for refereeId=" + refereeId);

        if (tournamentReferees.isEmpty()) {
            System.out.println("DEBUG: No tournament assignments found for refereeId=" + refereeId);
            return List.of();
        }

        // Get tournament IDs and filter by bracket conditions
        List<Long> validTournamentIds = tournamentReferees.stream()
                .map(tr -> tr.getTournament().getId())
                .distinct()
                .filter(tournamentId -> {
                    Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
                    if (bracket == null) {
                        System.out.println("DEBUG: No bracket found for tournament " + tournamentId);
                        return false;
                    }
                    boolean isValid = bracket.getScheduleVersionId() != null
                            && bracket.getStatus() == BracketStatus.LOCKED;
                    System.out.println("DEBUG: Tournament " + tournamentId + " bracket - scheduleVersionId: "
                            + bracket.getScheduleVersionId() + ", status: " + bracket.getStatus() + ", valid: "
                            + isValid);
                    return isValid;
                })
                .collect(Collectors.toList());

        System.out.println("DEBUG: Valid tournaments after bracket check: " + validTournamentIds);

        if (validTournamentIds.isEmpty()) {
            System.out.println(
                    "DEBUG: No valid tournaments found (bracket status not LOCKED or scheduleVersionId is null)");
            return List.of();
        }

        // Get all CONFIRMED tournament_registrations for these valid tournaments
        List<TournamentRegistration> registrations = validTournamentIds.stream()
                .flatMap(tournamentId -> {
                    List<TournamentRegistration> regs = registrationRepository.findByTournamentIdAndStatus(tournamentId,
                            TournamentRegistration.RegistrationStatus.CONFIRMED);
                    return regs.stream();
                })
                .collect(Collectors.toList());

        System.out.println("DEBUG: Found " + registrations.size() + " confirmed registrations");

        // For each registration, get roster members count and check-in status
        return registrations.stream()
                .map(reg -> {
                    List<TournamentRoster> rosters = rosterRepository.findByTournamentRegistrationId(reg.getId());
                    int memberCount = rosters.size();

                    // Get check-in status from team_check_in table
                    Optional<TeamCheckIn> checkIn = teamCheckInRepository.findByRegistrationId(reg.getId());

                    System.out.println("DEBUG: Registration ID " + reg.getId() + " - Team " + reg.getTeamName()
                            + " has " + memberCount + " members, check-in status: "
                            + checkIn.map(ci -> ci.getCheckInStatus().name()).orElse("null"));

                    TeamCheckInDTO.TeamCheckInDTOBuilder builder = TeamCheckInDTO.builder()
                            .registrationId(reg.getId())
                            .teamId(reg.getTeam() != null ? reg.getTeam().getId() : null)
                            .teamName(reg.getTeamName())
                            .teamLogo(reg.getTeamLogoUrl())
                            .tournamentId(reg.getTournament().getId())
                            .tournamentTitle(reg.getTournament().getTitle())
                            .registrationStatus(reg.getStatus().name())
                            .memberCount(memberCount);

                    // Add check-in data if exists
                    if (checkIn.isPresent()) {
                        TeamCheckIn ci = checkIn.get();
                        builder.checkInStatus(ci.getCheckInStatus().name())
                                .checkInTime(ci.getCheckInTime())
                                .checkInBy(ci.getCheckInByUser() != null ? ci.getCheckInByUser().getId() : null)
                                .disqualifyReason(ci.getDisqualifyReason());

                        // Get referee name
                        if (ci.getCheckInByUser() != null) {
                            builder.checkInByName(ci.getCheckInByUser().getUsername());
                        }
                    }

                    return builder.build();
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TeamCheckInDTO> getTeamsForCheckInFromMultipleTournaments(List<TournamentReferee> tournamentReferees) {
        // Get all referee IDs
        List<Long> refereeIds = tournamentReferees.stream()
                .map(TournamentReferee::getId)
                .collect(Collectors.toList());

        System.out.println("DEBUG: Getting teams for referee IDs: " + refereeIds);

        // Get all matches assigned to these referees
        List<Match> matches = matchRepository.findAllMatchesByTournamentRefereeIds(refereeIds);
        System.out.println("DEBUG: Found " + matches.size() + " matches assigned to these referees");

        // Extract unique registration IDs from these matches
        List<Long> registrationIds = matches.stream()
                .flatMap(match -> {
                    List<Long> ids = new java.util.ArrayList<>();
                    if (match.getTeamA() != null)
                        ids.add(match.getTeamA().getId());
                    if (match.getTeamB() != null)
                        ids.add(match.getTeamB().getId());
                    return ids.stream();
                })
                .distinct()
                .collect(Collectors.toList());

        System.out.println("DEBUG: Found " + registrationIds.size() + " unique teams from referee's matches");

        if (registrationIds.isEmpty()) {
            return List.of();
        }

        // Get tournament IDs and filter by bracket conditions
        List<Long> validTournamentIds = tournamentReferees.stream()
                .map(tr -> tr.getTournament().getId())
                .distinct()
                .filter(tournamentId -> {
                    Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
                    if (bracket == null)
                        return false;
                    return bracket.getScheduleVersionId() != null && bracket.getStatus() == BracketStatus.LOCKED;
                })
                .collect(Collectors.toList());

        if (validTournamentIds.isEmpty()) {
            return List.of();
        }

        // Get registrations that are in valid tournaments AND in referee's matches
        List<TournamentRegistration> registrations = registrationIds.stream()
                .map(registrationRepository::findById)
                .filter(Optional::isPresent)
                .map(Optional::get)
                .filter(reg -> validTournamentIds.contains(reg.getTournament().getId()))
                .filter(reg -> TournamentRegistration.RegistrationStatus.CONFIRMED.equals(reg.getStatus()))
                .collect(Collectors.toList());

        System.out.println("DEBUG: Found " + registrations.size()
                + " confirmed registrations in valid tournaments from referee's matches");

        // Build DTOs - ONLY include teams that have a check-in record
        List<TeamCheckInDTO> result = registrations.stream()
                .map(reg -> {
                    Optional<TeamCheckIn> checkIn = teamCheckInRepository.findByRegistrationId(reg.getId());

                    // Only return teams that have a check-in record (PENDING, CHECKED_IN, or
                    // DISQUALIFIED)
                    if (checkIn.isEmpty()) {
                        System.out.println("DEBUG: Team " + reg.getTeamName() + " (regId=" + reg.getId()
                                + ") has NO check-in record - SKIPPING");
                        return null;
                    }

                    System.out.println("DEBUG: Team " + reg.getTeamName() + " (regId=" + reg.getId()
                            + ") has check-in status: " + checkIn.get().getCheckInStatus().name());

                    List<TournamentRoster> rosters = rosterRepository.findByTournamentRegistrationId(reg.getId());
                    int memberCount = rosters.size();

                    return TeamCheckInDTO.builder()
                            .registrationId(reg.getId())
                            .teamId(reg.getTeam() != null ? reg.getTeam().getId() : null)
                            .teamName(reg.getTeamName())
                            .teamLogo(reg.getTeamLogoUrl())
                            .tournamentId(reg.getTournament().getId())
                            .tournamentTitle(reg.getTournament().getTitle())
                            .registrationStatus(reg.getStatus().toString())
                            .memberCount(memberCount)
                            .checkInStatus(checkIn.get().getCheckInStatus().name())
                            .checkInTime(checkIn.get().getCheckInTime())
                            .build();
                })
                .filter(dto -> dto != null) // Remove null entries (teams without check-in records)
                .collect(Collectors.toList());

        System.out.println("DEBUG: Returning " + result.size() + " teams with check-in records");
        long pendingCount = result.stream().filter(dto -> "PENDING".equals(dto.getCheckInStatus())).count();
        long checkedInCount = result.stream().filter(dto -> "CHECKED_IN".equals(dto.getCheckInStatus())).count();
        long disqualifiedCount = result.stream().filter(dto -> "DISQUALIFIED".equals(dto.getCheckInStatus())).count();
        System.out.println("DEBUG: PENDING=" + pendingCount + ", CHECKED_IN=" + checkedInCount + ", DISQUALIFIED="
                + disqualifiedCount);

        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TeamCheckInDTO> getTeamsForCheckInByDate(List<TournamentReferee> tournamentReferees, String dateStr) {
        // Parse date string (format: YYYY-MM-DD)
        java.time.LocalDate targetDate = java.time.LocalDate.parse(dateStr);

        // Get tournament IDs
        List<Long> tournamentIds = tournamentReferees.stream()
                .map(tr -> tr.getTournament().getId())
                .distinct()
                .collect(Collectors.toList());

        System.out.println("DEBUG: getTeamsForCheckInByDate - Tournaments: " + tournamentIds + ", Date: " + dateStr);

        // Filter tournaments where bracket.scheduleVersionId != null AND bracket.status
        // = LOCKED
        List<Long> validTournamentIds = tournamentIds.stream()
                .filter(tournamentId -> {
                    Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
                    if (bracket == null) {
                        System.out.println("DEBUG: No bracket found for tournament " + tournamentId);
                        return false;
                    }
                    boolean isValid = bracket.getScheduleVersionId() != null
                            && bracket.getStatus() == BracketStatus.LOCKED;
                    System.out.println("DEBUG: Tournament " + tournamentId + " bracket - scheduleVersionId: "
                            + bracket.getScheduleVersionId() + ", status: " + bracket.getStatus() + ", valid: "
                            + isValid);
                    return isValid;
                })
                .collect(Collectors.toList());

        System.out.println("DEBUG: Valid tournaments after bracket check: " + validTournamentIds);

        if (validTournamentIds.isEmpty()) {
            System.out.println(
                    "DEBUG: No valid tournaments found (bracket status not LOCKED or scheduleVersionId is null)");
            return List.of();
        }

        // Get all match schedules for this date in these valid tournaments
        List<MatchSchedule> schedules = matchScheduleRepository.findAll().stream()
                .filter(s -> s.getMatchDate() != null && s.getMatchDate().equals(targetDate))
                .filter(s -> {
                    Match match = s.getMatch();
                    if (match == null)
                        return false;
                    if (match.getBracketRound() == null)
                        return false;
                    if (match.getBracketRound().getBracketVersion() == null)
                        return false;
                    if (match.getBracketRound().getBracketVersion().getBracket() == null)
                        return false;
                    Tournament tournament = match.getBracketRound().getBracketVersion().getBracket().getTournament();
                    return validTournamentIds.contains(tournament.getId());
                })
                .collect(Collectors.toList());

        System.out.println("DEBUG: Found " + schedules.size() + " match schedules on " + dateStr);

        // Get unique team IDs from matches (from TournamentRegistration)
        java.util.Set<Long> teamIdsWithMatches = new java.util.HashSet<>();
        for (MatchSchedule schedule : schedules) {
            Match match = schedule.getMatch();
            if (match.getTeamA() != null && match.getTeamA().getTeam() != null) {
                teamIdsWithMatches.add(match.getTeamA().getTeam().getId());
            }
            if (match.getTeamB() != null && match.getTeamB().getTeam() != null) {
                teamIdsWithMatches.add(match.getTeamB().getTeam().getId());
            }
        }

        System.out.println("DEBUG: Team IDs with matches: " + teamIdsWithMatches);

        if (teamIdsWithMatches.isEmpty()) {
            return List.of();
        }

        // Get CONFIRMED registrations for these teams in these valid tournaments
        List<TournamentRegistration> registrations = registrationRepository.findAll().stream()
                .filter(reg -> validTournamentIds.contains(reg.getTournament().getId()))
                .filter(reg -> reg.getStatus() == TournamentRegistration.RegistrationStatus.CONFIRMED)
                .filter(reg -> reg.getTeam() != null && teamIdsWithMatches.contains(reg.getTeam().getId()))
                .collect(Collectors.toList());

        System.out.println("DEBUG: Found " + registrations.size() + " confirmed registrations");

        // Build DTOs with check-in status
        return registrations.stream()
                .map(reg -> {
                    List<TournamentRoster> rosters = rosterRepository.findByTournamentRegistrationId(reg.getId());
                    int memberCount = rosters.size();

                    // Get check-in status
                    Optional<TeamCheckIn> checkIn = teamCheckInRepository.findByRegistrationId(reg.getId());

                    TeamCheckInDTO.TeamCheckInDTOBuilder builder = TeamCheckInDTO.builder()
                            .registrationId(reg.getId())
                            .teamId(reg.getTeam() != null ? reg.getTeam().getId() : null)
                            .teamName(reg.getTeamName())
                            .teamLogo(reg.getTeamLogoUrl())
                            .tournamentId(reg.getTournament().getId())
                            .tournamentTitle(reg.getTournament().getTitle())
                            .registrationStatus(reg.getStatus().name())
                            .memberCount(memberCount);

                    // Add check-in data if exists
                    if (checkIn.isPresent()) {
                        TeamCheckIn ci = checkIn.get();
                        builder.checkInStatus(ci.getCheckInStatus().name())
                                .checkInTime(ci.getCheckInTime())
                                .checkInBy(ci.getCheckInByUser() != null ? ci.getCheckInByUser().getId() : null)
                                .disqualifyReason(ci.getDisqualifyReason());

                        // Get referee name
                        if (ci.getCheckInByUser() != null) {
                            builder.checkInByName(ci.getCheckInByUser().getUsername());
                        }
                    }

                    return builder.build();
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<MemberCheckInDTO> getTeamMembersForCheckIn(Long registrationId) {
        List<TournamentRoster> rosters = rosterRepository.findByRegistrationIdOrderByPositionAsc(registrationId);

        return rosters.stream().map(roster -> {
            User user = roster.getUser();

            // Get ban info from Ban entity - same logic as getTeamRoster
            String banReason = null;
            LocalDateTime banStartDate = null;
            LocalDateTime banEndDate = null;
            String banDuration = null;
            boolean isBanned = false;
            String banStatus = null;

            // Find the most recent ban for this user (check ACTIVE -> EXPIRED -> REVOKED)
            // Use method with JOIN FETCH to avoid lazy loading issues
            List<Ban> userBans = banRepository.findByUserAndStatusWithReport(user, BanStatus.ACTIVE);
            if (userBans.isEmpty()) {
                userBans = banRepository.findByUserAndStatusWithReport(user, BanStatus.EXPIRED);
            }
            if (userBans.isEmpty()) {
                userBans = banRepository.findByUserAndStatusWithReport(user, BanStatus.REVOKED);
            }

            if (!userBans.isEmpty()) {
                Ban ban = userBans.get(0);
                banStatus = ban.getStatus().name(); // ACTIVE, EXPIRED, or REVOKED

                if (ban.getStatus() == BanStatus.ACTIVE) {
                    isBanned = true;
                }

                // Get ban reason from the related report (with null safety)
                try {
                    if (ban.getReport() != null) {
                        banReason = ban.getReport().getReason();
                    }
                } catch (Exception e) {
                    // Ignore lazy loading or null reference errors
                    System.err.println("Could not load report for ban: " + e.getMessage());
                    banReason = null;
                }

                banStartDate = ban.getCreatedDate();
                banEndDate = ban.getExpireDate();
                banDuration = ban.getBanDurationText();
            }

            // Check for reports and map status
            String reportStatus = null;

            // Check all possible report statuses for this user
            List<Report> userReports = reportRepository.findByUserId(user.getId());
            if (!userReports.isEmpty()) {
                // Get the most recent report
                Report latestReport = userReports.stream()
                        .max((r1, r2) -> r1.getCreatedDate().compareTo(r2.getCreatedDate()))
                        .orElse(null);

                if (latestReport != null) {
                    Report.ReportStatus status = latestReport.getStatus();

                    // Map status: APPROVED status -> "Đã xử lý"
                    if (status == Report.ReportStatus.TOURNAMENT_LEADER_APPROVED) {
                        reportStatus = "ĐÃ_XỬ_LÝ";
                    }
                    // REJECTED status -> "Từ chối"
                    else if (status == Report.ReportStatus.TOURNAMENT_LEADER_REJECTED) {
                        reportStatus = "TỪ_CHỐI";
                    }
                    // PENDING -> "Đang chờ"
                    else {
                        reportStatus = "ĐANG_CHỜ";
                    }
                }
            }

            return MemberCheckInDTO.builder()
                    .rosterId(roster.getId())
                    .userId(user.getId())
                    .realName(user.getName())
                    .inGameName(roster.getInGameName())
                    .gameId(roster.getGameId())
                    .position(roster.getPosition().name())
                    .role(roster.getRole() != null ? roster.getRole().name() : "N/A")
                    .userAvatar(user.getAvatarUrl())
                    .email(user.getEmail())
                    .phoneNumber(user.getPhoneNumber())
                    .dateOfBirth(user.getDateOfBirth())
                    .gender(user.getGender() != null ? user.getGender().name() : null)
                    .identityCard(user.getIdentityCard())
                    .identityCardIssueDate(user.getIdentityCardIssueDate())
                    .identityCardIssuePlace(user.getIdentityCardIssuePlace())
                    .identityCardFrontImage(user.getIdentityCardFrontImage())
                    .identityCardBackImage(user.getIdentityCardBackImage())
                    .studentCardImage(user.getStudentCardImage())
                    .isBanned(isBanned)
                    .isCheckedIn(false) // Will be implemented later if needed
                    .banStatus(banStatus)
                    .banReason(banReason)
                    .banStartDate(banStartDate)
                    .banEndDate(banEndDate)
                    .banDuration(banDuration)
                    .reportStatus(reportStatus)
                    .build();
        }).collect(Collectors.toList());
    }
}
