package com.g96.base.dto.schedule;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.g96.base.model.BlackHour;
import com.g96.base.model.WeightConfig;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class ScheduleRuleConfigDTO {
    private Long id;
    private String name;
    private LocalDate startDate;
    private LocalDate endDate;
    private List<LocalDate> blackDays;
    private LocalTime workStart;
    private LocalTime workEnd;
    private List<BlackHour> blackHours;
    private List<Long> venueIds;
    private int matchDuration;
    private int maxMatchesPerTeamPerDay;
    private int minRestBetweenRounds;
    private WeightConfig weights;
}
