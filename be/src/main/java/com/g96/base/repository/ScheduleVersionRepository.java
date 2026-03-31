package com.g96.base.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.g96.base.model.ScheduleVersion;

public interface ScheduleVersionRepository extends JpaRepository<ScheduleVersion, Long> {

    ScheduleVersion findFirstByBracket_IdOrderByVersionNumberDesc(Long id);

    List<ScheduleVersion> findByBracket_Id(Long bracketId);

    @Query("SELECT sv FROM ScheduleVersion sv JOIN FETCH sv.scheduleRule WHERE sv.id = :id")
    Optional<ScheduleVersion> findByIdWithScheduleRule(@Param("id") Long id);
}
