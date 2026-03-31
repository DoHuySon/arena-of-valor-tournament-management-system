package com.g96.base.dto.match;

import java.time.LocalDate;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonSetter;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class MatchScheduleUpdateDTO {
    private LocalDate date;
    private LocalTime time;
    private String location;

    @JsonIgnore
    private boolean dateSet;

    @JsonIgnore
    private boolean timeSet;

    @JsonIgnore
    private boolean locationSet;

    @JsonSetter("date")
    public void assignDate(LocalDate date) {
        this.date = date;
        this.dateSet = true;
    }

    @JsonSetter("time")
    public void assignTime(LocalTime time) {
        this.time = time;
        this.timeSet = true;
    }

    @JsonSetter("location")
    public void assignLocation(String location) {
        this.location = location;
        this.locationSet = true;
    }
}

