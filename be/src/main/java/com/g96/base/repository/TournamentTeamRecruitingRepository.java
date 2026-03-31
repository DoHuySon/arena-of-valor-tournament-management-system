package com.g96.base.repository;

import com.g96.base.model.Team;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentTeamRecruiting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TournamentTeamRecruitingRepository extends JpaRepository<TournamentTeamRecruiting, Long> {

    Optional<TournamentTeamRecruiting> findByTournamentAndTeam(Tournament tournament, Team team);

    Optional<TournamentTeamRecruiting> findByTournamentIdAndTeamId(Long tournamentId, Long teamId);

    List<TournamentTeamRecruiting> findByTournamentAndIsRecruiting(Tournament tournament, Boolean isRecruiting);
}
