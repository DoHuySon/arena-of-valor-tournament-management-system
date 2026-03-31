package com.g96.base.repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import com.g96.base.dto.TournamentMonthlyStatsDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import com.g96.base.model.Tournament;

import jakarta.persistence.LockModeType;

import com.g96.base.model.Season;
import com.g96.base.enums.TournamentStatus;

@Repository
public interface TournamentRepository extends JpaRepository<Tournament, Long> {
    List<Tournament> findByStatusOrderByRegistrationOpenDateDesc(TournamentStatus status);

    List<Tournament> findByStatusInOrderByRegistrationOpenDateDesc(List<TournamentStatus> statuses);

    List<Tournament> findByStatusOrderByEndDateDesc(TournamentStatus status);

    List<Tournament> findByStatus(TournamentStatus status);

    List<Tournament> findByTitle(String title);

    Page<Tournament> findByStatus(TournamentStatus status, Pageable pageable);

    List<Tournament> findByCreatedById(Long userId);

    // For discover service
    List<Tournament> findByStatusIn(List<TournamentStatus> statuses);

    List<Tournament> findByStatusInAndCompetitionLocationContaining(List<TournamentStatus> statuses, String location);

    // For auto-finish scheduler
    List<Tournament> findByStatusAndEndDateBefore(TournamentStatus status, LocalDate endDate);

    // For season management
    long countBySeason(Season season);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Tournament t WHERE t.id = :id")
    Optional<Tournament> findByIdWithLock(@Param("id") Long id);
//    @Query("SELECT COUNT(t) FROM Tournament t WHERE t.status = :status")
//    long countByStatus(@Param("status") String status);
    long countByStatus(TournamentStatus status);
    @Query("SELECT new com.g96.base.dto.TournamentMonthlyStatsDTO(" +
            "MONTH(t.publishDate), YEAR(t.publishDate), COUNT(t)) " +
            "FROM Tournament t " +
            "WHERE t.publishDate >= :startDate " +
            "GROUP BY YEAR(t.publishDate), MONTH(t.publishDate) " +
            "ORDER BY YEAR(t.publishDate), MONTH(t.publishDate)")
    List<TournamentMonthlyStatsDTO> getMonthlyTournamentStats(@Param("startDate") LocalDateTime startDate);
}
