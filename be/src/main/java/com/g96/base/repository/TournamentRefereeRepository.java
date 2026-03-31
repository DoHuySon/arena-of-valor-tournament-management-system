package com.g96.base.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.g96.base.model.TournamentReferee;
import com.g96.base.model.User;

public interface TournamentRefereeRepository extends JpaRepository<TournamentReferee, Long> {

    Optional<TournamentReferee> findByUser(User user);

    @Query("SELECT tr FROM TournamentReferee tr WHERE tr.user.id = :userId")
    Optional<TournamentReferee> findByUserId(@Param("userId") Long userId);

    @Query("SELECT tr FROM TournamentReferee tr WHERE tr.user = :user")
    List<TournamentReferee> findAllByUser(@Param("user") User user);

    List<TournamentReferee> findByTournamentId(Long tournamentId);
    
    @Query("SELECT CASE WHEN COUNT(tr) > 0 THEN true ELSE false END FROM TournamentReferee tr WHERE tr.tournament.id = :tournamentId AND tr.user.id = :userId")
    boolean existsByTournamentIdAndUserId(@Param("tournamentId") Long tournamentId, @Param("userId") Long userId);
    
    @Query("SELECT tr FROM TournamentReferee tr WHERE tr.tournament.id = :tournamentId AND tr.user.id = :userId")
    Optional<TournamentReferee> findByTournamentIdAndUserId(@Param("tournamentId") Long tournamentId, @Param("userId") Long userId);
    
    @Query("SELECT tr FROM TournamentReferee tr WHERE tr.user.id = :userId AND tr.tournament.id != :tournamentId AND tr.status = com.g96.base.enums.TournamentRefereeStatus.ACTIVE")
    Optional<TournamentReferee> findActiveRefereeInOtherTournament(@Param("userId") Long userId, @Param("tournamentId") Long tournamentId);
}