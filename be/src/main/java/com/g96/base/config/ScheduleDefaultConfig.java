package com.g96.base.config;

import java.time.LocalTime;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import lombok.Data;

@Configuration
@ConfigurationProperties(prefix = "schedule.default")
@Data
public class ScheduleDefaultConfig {
    private String name = "Bản mặc định";

    private String workStart = "09:00";

    private String workEnd = "18:00";

    private Integer matchDuration = 60;

    private Integer maxMatchesPerTeamPerDay = 5;

    private Integer minRestBetweenRounds = 10;

    public LocalTime getWorkStartTime() {
        return LocalTime.parse(workStart);
    }

    public LocalTime getWorkEndTime() {
        return LocalTime.parse(workEnd);
    }
}
