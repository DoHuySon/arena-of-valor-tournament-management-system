package com.g96.base.repository;

import java.lang.StackWalker.Option;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.g96.base.enums.Position;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentWaitingList;

@Repository
public interface TournamentWaitingListRepository extends JpaRepository<TournamentWaitingList, Long> {

    Optional<TournamentWaitingList> findByUserIdAndTournamentId(Long userId, Long tournamentId);

    @Query("SELECT w FROM TournamentWaitingList w " +
            "WHERE w.tournament = :tournament " +
            "AND w.isSeeking = true " +
            "AND (:searchTerm IS NULL OR LOWER(w.user.name) LIKE LOWER(CONCAT('%', :searchTerm, '%'))) " +
            "AND (:positions IS NULL OR w.mainPosition IN :positions OR w.subPosition IN :positions)")
    Page<TournamentWaitingList> findByFilterAndTournament(
            @Param("tournament") Tournament tournament,
            @Param("searchTerm") String searchTerm,
            @Param("positions") List<Position> positions,
            Pageable pageable);

    /**
     * Tìm những người chơi available trong waiting list
     * - Đang seeking (isSeeking = true)
     * - Chưa có team active
     * - Filter theo position và search term
     */
    @Query("""
                SELECT wl FROM TournamentWaitingList wl
                WHERE wl.tournament.id = :tournamentId
                AND wl.isSeeking = true
                AND NOT EXISTS (
                    SELECT tm FROM TeamMember tm
                    WHERE tm.user.id = wl.user.id
                    AND tm.status = 'ACTIVE'
                )
                AND (:position IS NULL OR wl.mainPosition = :position OR wl.subPosition = :position)
                AND (:search IS NULL OR LOWER(wl.user.name) LIKE LOWER(CONCAT('%', :search, '%')))
                ORDER BY wl.createdDate ASC
            """)
    List<TournamentWaitingList> findAvailablePlayersForTournament(
            @Param("tournamentId") Long tournamentId,
            @Param("position") Position position,
            @Param("search") String search);

    boolean existsByTournamentIdAndUserId(Long tournamentId, Long userId);
}
