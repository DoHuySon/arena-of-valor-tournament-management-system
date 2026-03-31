package com.g96.base.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.g96.base.model.TournamentFeedback;

@Repository
public interface TournamentFeedbackRepository extends JpaRepository<TournamentFeedback, Long> {

    // Check if user has already submitted feedback for this tournament
    boolean existsByUserIdAndTournamentId(Long userId, Long tournamentId);

    // Check if user has actually submitted feedback (not just placeholder)
    @Query("SELECT CASE WHEN COUNT(f) > 0 THEN true ELSE false END FROM TournamentFeedback f " +
            "WHERE f.user.id = :userId AND f.tournament.id = :tournamentId AND f.overallRating > 0")
    boolean hasActuallySubmittedFeedback(@Param("userId") Long userId, @Param("tournamentId") Long tournamentId);

    // Get feedback by user and tournament
    Optional<TournamentFeedback> findByUserIdAndTournamentId(Long userId, Long tournamentId);

    // Get all feedbacks for a tournament
    List<TournamentFeedback> findByTournamentId(Long tournamentId);

    // Find by feedback token
    Optional<TournamentFeedback> findByFeedbackToken(String feedbackToken);

    // Get feedback statistics for tournament
    @Query("SELECT AVG(f.overallRating) FROM TournamentFeedback f WHERE f.tournament.id = :tournamentId")
    Double getAverageOverallRating(@Param("tournamentId") Long tournamentId);

    @Query("SELECT AVG(f.organizationRating) FROM TournamentFeedback f WHERE f.tournament.id = :tournamentId")
    Double getAverageOrganizationRating(@Param("tournamentId") Long tournamentId);

    @Query("SELECT AVG(f.systemRating) FROM TournamentFeedback f WHERE f.tournament.id = :tournamentId")
    Double getAverageSystemRating(@Param("tournamentId") Long tournamentId);

    @Query("SELECT AVG(f.prizeRating) FROM TournamentFeedback f WHERE f.tournament.id = :tournamentId")
    Double getAveragePrizeRating(@Param("tournamentId") Long tournamentId);

    @Query("SELECT AVG(f.experienceRating) FROM TournamentFeedback f WHERE f.tournament.id = :tournamentId")
    Double getAverageExperienceRating(@Param("tournamentId") Long tournamentId);

    @Query("SELECT COUNT(f) FROM TournamentFeedback f WHERE f.tournament.id = :tournamentId")
    Long countFeedbacksByTournamentId(@Param("tournamentId") Long tournamentId);
}
