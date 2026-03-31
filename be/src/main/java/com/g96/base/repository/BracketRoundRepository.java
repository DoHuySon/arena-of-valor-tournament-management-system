package com.g96.base.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.g96.base.model.BracketRound;

public interface BracketRoundRepository extends JpaRepository<BracketRound, Long> {
    List<BracketRound> findByBracket_IdOrderByRoundNumberAsc(Long bracketId);

    List<BracketRound> findByBracketVersion_IdOrderByRoundNumberAsc(Long versionId);

    void deleteByBracketVersion_Id(Long versionId);
}
