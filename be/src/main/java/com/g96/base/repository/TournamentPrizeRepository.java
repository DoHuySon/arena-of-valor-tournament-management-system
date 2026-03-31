package com.g96.base.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import com.g96.base.model.TournamentPrize;
import java.util.List;

@Repository
@Transactional
public interface TournamentPrizeRepository extends JpaRepository<TournamentPrize, Long> {
    List<TournamentPrize> findByTournamentId(Long tournamentId);

    @Modifying
    @Query("DELETE FROM TournamentPrize p WHERE p.tournament.id = :tournamentId")
    void deleteByTournamentId(Long tournamentId);
}