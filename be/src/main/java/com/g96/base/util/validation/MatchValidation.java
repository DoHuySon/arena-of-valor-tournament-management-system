package com.g96.base.util.validation;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

import com.g96.base.enums.MatchFinishType;
import com.g96.base.enums.MatchStatus;
import com.g96.base.model.Match;
import com.g96.base.model.MatchSchedule;
import com.g96.base.model.Report;
import com.g96.base.repository.ReportRepository;
import com.g96.base.repository.TeamCheckInRepository;

public final class MatchValidation {

    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm dd/MM");

    private MatchValidation() {
    }

    public static void validateAll(Match match,
            MatchSchedule schedule,
            LocalDateTime now,
            ReportRepository reportRepository,
            TeamCheckInRepository teamCheckInRepository,
            List<String> warnings,
            List<String> errors) {

        validateOverdue(match, schedule, now, warnings);
        validateReports(match, reportRepository, errors);
        validatePreMatchCheckIn(match, schedule, now, teamCheckInRepository, warnings);
        validateFinishedWithoutWinner(match, warnings);
        validateDelayedStart(match, schedule, now, warnings);
    }

    public static void validateOverdue(Match match,
            MatchSchedule schedule,
            LocalDateTime now,
            List<String> warnings) {
        if (match == null || schedule == null) {
            return;
        }

        LocalDate date = schedule.getMatchDate();
        LocalTime startTime = schedule.getStartTime();
        LocalTime endTime = schedule.getEndTime();

        if (date == null || startTime == null) {
            return;
        }

        LocalDateTime startDateTime = LocalDateTime.of(date, startTime);

        if (match.getStatus() == MatchStatus.waiting && startDateTime.isBefore(now)) {
            warnings.add(buildOverdueStartWarning(match, startDateTime));
        }

        if (endTime != null) {
            LocalDateTime endDateTime = LocalDateTime.of(date, endTime);
            if (endDateTime.isBefore(now) && match.getStatus() != MatchStatus.finished) {
                warnings.add(buildOverdueEndWarning(match, endDateTime));
            }
        }
    }

    public static void validateReports(Match match,
            ReportRepository reportRepository,
            List<String> errors) {
        if (match == null) {
            return;
        }

        // Chỉ check những report chưa đọc (isRead = false hoặc null)
        List<Report> unreadReports = reportRepository.findUnreadInMatchReportsByMatchId(match.getId());
        if (!unreadReports.isEmpty()) {
            Report latestReport = unreadReports.get(0);
            errors.add("Report: " + latestReport.getReason());
        }
    }

    public static void validatePreMatchCheckIn(Match match,
            MatchSchedule schedule,
            LocalDateTime now,
            TeamCheckInRepository teamCheckInRepository,
            List<String> warnings) {
        if (match == null || schedule == null) {
            return;
        }

        LocalDate date = schedule.getMatchDate();
        LocalTime startTime = schedule.getStartTime();

        if (date == null || startTime == null) {
            return;
        }

        LocalDateTime startDateTime = LocalDateTime.of(date, startTime);
        LocalDateTime tenMinutesBeforeStart = startDateTime.minusMinutes(10);

        if (tenMinutesBeforeStart.isAfter(now)
                || startDateTime.isBefore(now)
                || startDateTime.isEqual(now)) {
            return;
        }

        if (match.getTeamA() != null && !isTeamCheckedIn(teamCheckInRepository, match.getTeamA().getId())) {
            String teamName = match.getTeamA().getTeamName() != null ? match.getTeamA().getTeamName() : "Đội A";
            warnings.add(String.format("Còn 10 phút nữa đến trận mà %s chưa check-in", teamName));
        }

        if (match.getTeamB() != null && !isTeamCheckedIn(teamCheckInRepository, match.getTeamB().getId())) {
            String teamName = match.getTeamB().getTeamName() != null ? match.getTeamB().getTeamName() : "Đội B";
            warnings.add(String.format("Còn 10 phút nữa đến trận mà %s chưa check-in", teamName));
        }
    }

    public static void validateFinishedWithoutWinner(Match match,
            List<String> warnings) {
        if (match == null) {
            return;
        }

        if (match.getStatus() != MatchStatus.finished) {
            return;
        }

        if (match.getFinishType() == MatchFinishType.DOUBLE_FORFEIT) {
            return;
        }

        if (match.getWinner() == null) {
            warnings.add(String.format("Trận %s đã finished nhưng chưa có đội thắng",
                    buildMatchLabel(match)));
        }
    }

    public static void validateDelayedStart(Match match,
            MatchSchedule schedule,
            LocalDateTime now,
            List<String> warnings) {
        if (match == null || schedule == null) {
            return;
        }

        if (match.getStatus() != MatchStatus.pending && match.getStatus() != MatchStatus.waiting) {
            return;
        }

        LocalDate date = schedule.getMatchDate();
        LocalTime startTime = schedule.getStartTime();
        if (date == null || startTime == null) {
            return;
        }

        LocalDateTime startDateTime = LocalDateTime.of(date, startTime);
        LocalDateTime threshold = startDateTime.plusMinutes(15);

        if (now.isBefore(threshold)) {
            return;
        }

        long minutesLate = Duration.between(startDateTime, now).toMinutes();
        warnings.add(String.format(
                "Trận %s đã qua giờ bắt đầu dự kiến %d phút nhưng vẫn chưa bắt đầu (status: %s)",
                buildMatchLabel(match),
                minutesLate,
                match.getStatus()));
    }

    private static boolean isTeamCheckedIn(TeamCheckInRepository teamCheckInRepository, Long registrationId) {
        if (registrationId == null) {
            return false;
        }
        return teamCheckInRepository.findByRegistrationId(registrationId)
                .map(checkIn -> "CHECKED_IN".equals(checkIn.getCheckInStatus()))
                .orElse(false);
    }

    private static String buildOverdueStartWarning(Match match, LocalDateTime startDateTime) {
        return String.format("Trận %s đã tới giờ bắt đầu (%s) nhưng trạng thái vẫn là %s",
                buildMatchLabel(match),
                startDateTime.format(DATE_TIME_FORMATTER),
                match.getStatus());
    }

    private static String buildOverdueEndWarning(Match match, LocalDateTime endDateTime) {
        return String.format("Trận %s đã quá giờ kết thúc dự kiến (%s) nhưng vẫn chưa finished",
                buildMatchLabel(match),
                endDateTime.format(DATE_TIME_FORMATTER));
    }

    private static String buildMatchLabel(Match match) {
        String roundName = match.getBracketRound() != null ? match.getBracketRound().getName() : "N/A";
        Integer matchOrder = match.getMatchOrder();
        if (matchOrder != null) {
            return String.format("%s - Trận %d", roundName, matchOrder);
        }
        return String.format("%s (ID %d)", roundName, match.getId());
    }
}
