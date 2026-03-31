package com.g96.base.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.g96.base.model.BracketSeedTeam;

@Repository
public interface BracketSeedTeamRepository extends JpaRepository<BracketSeedTeam, Long> {
    void deleteByBracketRule_Id(Long bracketRuleId);
}
