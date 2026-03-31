package com.g96.base.util.validation;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.g96.base.model.Match;
import com.g96.base.model.MatchRelation;
import com.g96.base.model.MatchSchedule;
import com.g96.base.model.ScheduleVersion;
import com.g96.base.repository.MatchRelationRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class ScheduleValidator {

        private final MatchRelationRepository matchRelationRepository;

        /**
         * Validate schedule version trước khi publish
         * - Check missing fields (matchDate, startTime)
         * - Check venue hoặc location phải có ít nhất 1
         * - Check parent match không được diễn ra trước child match
         */
        public void validateScheduleStructure(ScheduleVersion scheduleVersion) {
                if (scheduleVersion == null) {
                        throw new IllegalStateException("Schedule version is required for validation");
                }

                List<MatchSchedule> matchSchedules = scheduleVersion.getMatchSchedules();
                if (matchSchedules == null || matchSchedules.isEmpty()) {
                        throw new IllegalStateException(
                                        "Schedule version must contain match schedules before publishing");
                }

                // Tạo map để dễ truy cập match schedule theo match ID
                Map<Long, MatchSchedule> scheduleMap = new HashMap<>();
                for (MatchSchedule ms : matchSchedules) {
                        if (ms.getMatch() != null && ms.getMatch().getId() != null) {
                                scheduleMap.put(ms.getMatch().getId(), ms);
                        }
                }

                // Validate từng match schedule
                for (MatchSchedule matchSchedule : matchSchedules) {
                        validateMatchScheduleFields(matchSchedule);
                }

                // Validate thứ tự thời gian: parent match không được diễn ra trước child match
                validateMatchTimeOrder(matchSchedules, scheduleMap);
        }

        /**
         * Validate các field bắt buộc của match schedule
         */
        private void validateMatchScheduleFields(MatchSchedule matchSchedule) {
                if (matchSchedule.getMatch() == null) {
                        throw new IllegalStateException("Match schedule phải có match");
                }

                Long matchId = matchSchedule.getMatch().getId();
                if (matchId == null) {
                        throw new IllegalStateException("Match schedule phải có match ID");
                }

                // Check missing fields
                if (matchSchedule.getMatchDate() == null) {
                        throw new IllegalStateException(
                                        String.format("Trận %d: Thiếu ngày diễn ra (matchDate)", matchId));
                }

                if (matchSchedule.getStartTime() == null) {
                        throw new IllegalStateException(
                                        String.format("Trận %d: Thiếu giờ bắt đầu (startTime)", matchId));
                }

                // Venue hoặc location phải có ít nhất 1
                if (matchSchedule.getVenue() == null
                                && (matchSchedule.getLocation() == null
                                                || matchSchedule.getLocation().trim().isEmpty())) {
                        throw new IllegalStateException(
                                        String.format("Trận %d: Phải có venue hoặc location", matchId));
                }
        }

        /**
         * Validate thứ tự thời gian: parent match không được diễn ra trước child match
         */
        private void validateMatchTimeOrder(List<MatchSchedule> matchSchedules, Map<Long, MatchSchedule> scheduleMap) {
                for (MatchSchedule matchSchedule : matchSchedules) {
                        Match match = matchSchedule.getMatch();
                        if (match == null || match.getId() == null) {
                                continue;
                        }

                        LocalDateTime matchDateTime = LocalDateTime.of(matchSchedule.getMatchDate(),
                                        matchSchedule.getStartTime());

                        // Lấy children matches
                        List<MatchRelation> childRelations = matchRelationRepository
                                        .findByParentMatch_Id(match.getId());

                        for (MatchRelation relation : childRelations) {
                                Match childMatch = relation.getChildMatch();
                                if (childMatch == null || childMatch.getId() == null) {
                                        continue;
                                }

                                MatchSchedule childSchedule = scheduleMap.get(childMatch.getId());
                                if (childSchedule == null) {
                                        // Child match không có schedule - có thể là bye match hoặc placeholder
                                        continue;
                                }

                                // Skip nếu child schedule không có date/time
                                if (childSchedule.getMatchDate() == null || childSchedule.getStartTime() == null) {
                                        continue;
                                }

                                LocalDateTime childDateTime = LocalDateTime.of(childSchedule.getMatchDate(),
                                                childSchedule.getStartTime());

                                // Parent match không được diễn ra trước child match
                                if (matchDateTime.isBefore(childDateTime)) {
                                        throw new IllegalStateException(
                                                        String.format(
                                                                        "Trận %d: Match cha không được diễn ra trước match con %d (cha: %s, con: %s)",
                                                                        match.getId(), childMatch.getId(),
                                                                        matchDateTime,
                                                                        childDateTime));
                                }
                        }
                }
        }
}
