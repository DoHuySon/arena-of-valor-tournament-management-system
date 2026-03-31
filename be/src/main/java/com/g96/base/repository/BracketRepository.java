package com.g96.base.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.g96.base.model.Bracket;
import com.g96.base.model.Tournament;

public interface BracketRepository extends JpaRepository<Bracket, Long> {
    Bracket findByTournament_Id(Long tournamentId);

    Optional<Bracket> findByIdAndTournament_Id(Long id, Long tournamentId);

    Optional<Bracket> findByTournament(Tournament tournament);

    boolean existsByTournament(Tournament tournament);

    @Query("SELECT b FROM Bracket b WHERE " +
           "(b.isBracketPublished = false OR b.isBracketPublished IS NULL) " +
           "AND b.bracketAutoPublishAt IS NOT NULL " +
           "AND b.bracketAutoPublishAt < :threshold")
    List<Bracket> findByIsBracketPublishedFalseAndBracketAutoPublishAtIsNotNullAndBracketAutoPublishAtBefore(
            @Param("threshold") LocalDateTime threshold);

    @Query("SELECT b FROM Bracket b WHERE " +
           "(b.isSchedulePublished = false OR b.isSchedulePublished IS NULL) " +
           "AND b.scheduleAutoPublishAt IS NOT NULL " +
           "AND b.scheduleAutoPublishAt < :threshold")
    List<Bracket> findByIsSchedulePublishedFalseAndScheduleAutoPublishAtIsNotNullAndScheduleAutoPublishAtBefore(
            @Param("threshold") LocalDateTime threshold);
}
