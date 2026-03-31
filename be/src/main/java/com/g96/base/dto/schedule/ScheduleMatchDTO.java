package com.g96.base.dto.schedule;

import java.time.LocalDate;
import java.time.LocalTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScheduleMatchDTO {
    private Long matchId;
    private LocalDate date;
    private LocalTime time;
    private String location;
}
