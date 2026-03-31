package com.g96.base.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.g96.base.model.TournamentPayout;
import com.g96.base.model.TournamentPayout.PayoutStatus;

@Repository
public interface TournamentPayoutRepository extends JpaRepository<TournamentPayout, Long> {

    Optional<TournamentPayout> findByTournamentId(Long tournamentId);

    List<TournamentPayout> findByStatus(PayoutStatus status);

    Page<TournamentPayout> findByStatus(PayoutStatus status, Pageable pageable);

    @Query("SELECT p FROM TournamentPayout p " +
            "LEFT JOIN p.tournament t " +
            "LEFT JOIN t.season s " +
            "WHERE (:search IS NULL OR :search = '' OR " +
            "LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(s.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(t.organizationUnit) LIKE LOWER(CONCAT('%', :search, '%'))) " +
            "AND (:status IS NULL OR p.status = :status)")
    Page<TournamentPayout> findWithFilters(
            @Param("search") String search,
            @Param("status") PayoutStatus status,
            Pageable pageable);

    boolean existsByTournamentId(Long tournamentId);

    @Query("SELECT COALESCE(SUM(p.totalAmount), 0) FROM TournamentPayout p WHERE p.status = :status")
    Long sumTotalAmountByStatus(@Param("status") PayoutStatus status);
}
