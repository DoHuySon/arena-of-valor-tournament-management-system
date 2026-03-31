package com.g96.base.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.g96.base.model.BracketVersion;

@Repository
public interface BracketVersionRepository extends JpaRepository<BracketVersion, Long> {
    List<BracketVersion> findByBracket_IdOrderByVersionNumberDesc(Long bracketId);

    BracketVersion findFirstByBracket_IdOrderByVersionNumberDesc(Long bracketId);
}
