package com.g96.base.repository;

import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface TournamentRuleRepository extends JpaRepository<TournamentRule, Long>{
    List<TournamentRule> findByTournamentId(Long tournamentId);
    
    @Transactional
    @Modifying
    @Query("DELETE FROM TournamentRule tr WHERE tr.tournament.id = :tournamentId")
    void deleteByTournamentId(@Param("tournamentId") Long tournamentId);
}
