package com.g96.base.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.g96.base.enums.ChildPosition;
import com.g96.base.model.MatchRelation;

@Repository
public interface MatchRelationRepository extends JpaRepository<MatchRelation, Long> {
    List<MatchRelation> findByParentMatch_Id(Long parentMatchId);

    Optional<MatchRelation> findByParentMatch_IdAndChildPosition(Long parentMatchId, ChildPosition childPosition);

    List<MatchRelation> findByChildMatch_Id(Long childMatchId);

    void deleteByParentMatch_Id(Long parentMatchId);

    void deleteByChildMatch_BracketRound_BracketVersion_Id(Long versionId);
}
