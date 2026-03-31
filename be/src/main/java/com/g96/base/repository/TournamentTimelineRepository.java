package com.g96.base.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import com.g96.base.model.TournamentTimeline;
import java.util.List;

@Repository
@Transactional
public interface TournamentTimelineRepository extends JpaRepository<TournamentTimeline, Long> {
    List<TournamentTimeline> findByTournamentId(Long tournamentId);

    @Modifying
    @Query("DELETE FROM TournamentTimeline t WHERE t.tournament.id = :tournamentId")
    void deleteByTournamentId(Long tournamentId);
}