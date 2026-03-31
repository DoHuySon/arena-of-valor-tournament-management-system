package com.g96.base.model;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.EqualsAndHashCode;

@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "schedule_rules")
public class ScheduleRule {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name")
    private String name;

    @JsonIgnore
    @OneToOne(mappedBy = "scheduleRule", fetch = FetchType.LAZY)
    private ScheduleVersion scheduleVersion;

    private LocalDate startDate;
    private LocalDate endDate;

    @ElementCollection
    private List<LocalDate> blackDays;

    private LocalTime workStart;
    private LocalTime workEnd;

    @OneToMany(mappedBy = "scheduleRule", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    private List<BlackHour> blackHours;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "schedule_rule_venue_ids", joinColumns = @JoinColumn(name = "schedule_rule_id"))
    @Column(name = "venue_id")
    private List<Long> venueIds;

    private Integer matchDuration;
    private Integer maxMatchesPerTeamPerDay;
    private Integer minRestBetweenRounds;

    @Embedded
    private WeightConfig weights;
}
