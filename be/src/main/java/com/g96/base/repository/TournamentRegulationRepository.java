package com.g96.base.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import com.g96.base.model.TournamentRegulation;
import java.util.List;

@Repository
@Transactional
public interface TournamentRegulationRepository extends JpaRepository<TournamentRegulation, Long> {
    List<TournamentRegulation> findByTournamentId(Long tournamentId);

    @Modifying
    @Query("DELETE FROM TournamentRegulation r WHERE r.tournament.id = :tournamentId")
    void deleteByTournamentId(Long tournamentId);
}