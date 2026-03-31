package com.g96.base.dto.schedule;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScheduleVersionDetailDTO {
    private String name;
    private ScheduleRuleConfigDTO rule;
    private List<ScheduleMatchDTO> schedules;
}
