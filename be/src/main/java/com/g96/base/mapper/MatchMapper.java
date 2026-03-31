package com.g96.base.mapper;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.g96.base.dto.GlobalMatchResultDTO;
import com.g96.base.dto.MatchResultDTO;
import com.g96.base.dto.match.TeamInfoDTO;
import com.g96.base.enums.MatchStatus;
import com.g96.base.model.Match;
import com.g96.base.model.MatchSchedule;
import com.g96.base.model.TournamentRegistration;

@Mapper(componentModel = "spring")
public interface MatchMapper {

    @Mapping(target = "teamA", expression = "java(match.getTeamA() != null ? toTeamInfoDTO(match.getTeamA()) : null)")
    @Mapping(target = "teamB", expression = "java(match.getTeamB() != null ? toTeamInfoDTO(match.getTeamB()) : null)")
    @Mapping(target = "scoreA", expression = "java(resolveTeamScore(match, true))")
    @Mapping(target = "scoreB", expression = "java(resolveTeamScore(match, false))")
    @Mapping(target = "roundName", source = "bracketRound.name")
    @Mapping(target = "roundNumber", source = "bracketRound.roundNumber")
    @Mapping(target = "statusDisplay", expression = "java(getStatusDisplay(match.getStatus()))")
    @Mapping(target = "winnerId", source = "winner.id")
    @Mapping(target = "winnerName", source = "winner.teamName")
    @Mapping(target = "format", expression = "java(match.getFormat() != null ? match.getFormat().name() : null)")
    @Mapping(target = "scheduledTime", expression = "java(resolveScheduledTime(match))")
    @Mapping(target = "finishType", source = "finishType")
    MatchResultDTO toMatchResultDTO(Match match);

    @Mapping(target = "matchId", source = "id")
    @Mapping(target = "teamA", expression = "java(match.getTeamA() != null ? toTeamInfoDTO(match.getTeamA()) : null)")
    @Mapping(target = "teamB", expression = "java(match.getTeamB() != null ? toTeamInfoDTO(match.getTeamB()) : null)")
    @Mapping(target = "scoreA", expression = "java(resolveTeamScore(match, true))")
    @Mapping(target = "scoreB", expression = "java(resolveTeamScore(match, false))")
    @Mapping(target = "roundName", source = "bracketRound.name")
    @Mapping(target = "roundNumber", source = "bracketRound.roundNumber")
    @Mapping(target = "statusDisplay", expression = "java(getStatusDisplay(match.getStatus()))")
    @Mapping(target = "winnerId", source = "winner.id")
    @Mapping(target = "winnerName", source = "winner.teamName")
    @Mapping(target = "format", expression = "java(match.getFormat() != null ? match.getFormat().name() : null)")
    @Mapping(target = "scheduledTime", expression = "java(resolveScheduledTime(match))")
    @Mapping(target = "tournamentId", expression = "java(resolveTournamentId(match))")
    @Mapping(target = "tournamentName", expression = "java(resolveTournamentName(match))")
    @Mapping(target = "tournamentStatus", expression = "java(resolveTournamentStatus(match))")
    GlobalMatchResultDTO toGlobalMatchResultDTO(Match match);

    @Mapping(target = "registrationId", source = "id")
    @Mapping(target = "logoUrl", source = "teamLogoUrl")
    TeamInfoDTO toTeamInfoDTO(TournamentRegistration registration);

    default Integer resolveTeamScore(Match match, boolean isTeamA) {
        return isTeamA ? match.getScoreTeamA() : match.getScoreTeamB();
    }

    default String getStatusDisplay(MatchStatus status) {
        if (status == null) {
            return "Chưa xác định";
        }

        switch (status) {
            case pending:
                return "Sắp diễn ra";
            case waiting:
                return "Đang chờ";
            case running:
                return "Đang diễn ra";
            case finished:
                return "Đã hoàn thành";
            default:
                return status.name();
        }
    }

    default LocalDateTime resolveScheduledTime(Match match) {
        // Get the current schedule version ID from bracket
        if (match.getBracketRound() == null ||
                match.getBracketRound().getBracket() == null) {
            return null;
        }

        Long scheduleVersionId = match.getBracketRound().getBracket().getScheduleVersionId();
        if (scheduleVersionId == null || match.getMatchSchedules() == null) {
            return null;
        }

        // Find the matching MatchSchedule for this schedule version
        for (MatchSchedule schedule : match.getMatchSchedules()) {
            if (schedule.getScheduleVersion() != null &&
                    scheduleVersionId.equals(schedule.getScheduleVersion().getId())) {

                LocalDate date = schedule.getMatchDate();
                LocalTime time = schedule.getStartTime();

                if (date != null && time != null) {
                    return LocalDateTime.of(date, time);
                }
            }
        }

        return null;
    }

    default Long resolveTournamentId(Match match) {
        if (match.getBracketRound() == null ||
                match.getBracketRound().getBracket() == null ||
                match.getBracketRound().getBracket().getTournament() == null) {
            return null;
        }
        return match.getBracketRound().getBracket().getTournament().getId();
    }

    default String resolveTournamentName(Match match) {
        if (match.getBracketRound() == null ||
                match.getBracketRound().getBracket() == null ||
                match.getBracketRound().getBracket().getTournament() == null) {
            return null;
        }
        return match.getBracketRound().getBracket().getTournament().getTitle();
    }

    default String resolveTournamentStatus(Match match) {
        if (match.getBracketRound() == null ||
                match.getBracketRound().getBracket() == null ||
                match.getBracketRound().getBracket().getTournament() == null ||
                match.getBracketRound().getBracket().getTournament().getStatus() == null) {
            return null;
        }
        return match.getBracketRound().getBracket().getTournament().getStatus().name();
    }
}
