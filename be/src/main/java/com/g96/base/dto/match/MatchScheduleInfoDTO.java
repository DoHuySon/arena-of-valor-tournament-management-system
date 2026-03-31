package com.g96.base.dto.match;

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
public class MatchScheduleInfoDTO {
    private LocalDate date;
    private LocalTime time;
    private String location;
}

