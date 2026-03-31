package com.g96.base.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.g96.base.model.SlotReservation;
import com.g96.base.model.SlotReservation.ReservationStatus;

@Repository
public interface SlotReservationRepository extends JpaRepository<SlotReservation, Long> {

       @Query("SELECT sr FROM SlotReservation sr WHERE sr.tournament.id = :tournamentId " +
                     "AND sr.team.id = :teamId AND sr.status = 'RESERVED'")
       Optional<SlotReservation> findActiveReservation(@Param("tournamentId") Long tournamentId,
                     @Param("teamId") Long teamId);

       @Query("SELECT COUNT(sr) FROM SlotReservation sr WHERE sr.tournament.id = :tournamentId " +
                     "AND sr.status = 'RESERVED' AND sr.expiresAt > :now")
       long countActiveReservations(@Param("tournamentId") Long tournamentId,
                     @Param("now") LocalDateTime now);

       @Query("SELECT sr FROM SlotReservation sr WHERE sr.status = 'RESERVED' " +
                     "AND sr.expiresAt <= :now")
       List<SlotReservation> findExpiredReservations(@Param("now") LocalDateTime now);

       Optional<SlotReservation> findByOrderCode(Long orderCode);

       @Query("SELECT sr FROM SlotReservation sr WHERE sr.tournament.id = :tournamentId " +
                     "AND sr.team.id = :teamId ORDER BY sr.createdAt DESC")
       List<SlotReservation> findByTournamentAndTeam(@Param("tournamentId") Long tournamentId,
                     @Param("teamId") Long teamId);

       @Modifying
       @Query("UPDATE SlotReservation sr SET sr.status = 'EXPIRED' " +
                     "WHERE sr.status = 'RESERVED' AND sr.expiresAt <= :now")
       int expireOldReservations(@Param("now") LocalDateTime now);

       @Query("SELECT COUNT(sr) > 0 FROM SlotReservation sr WHERE sr.user.id = :userId " +
                     "AND sr.status = 'RESERVED' AND sr.expiresAt > :now")
       boolean hasActiveReservation(@Param("userId") Long userId,
                     @Param("now") LocalDateTime now);

       @Query("SELECT sr FROM SlotReservation sr WHERE sr.tournament.id = :tournamentId " +
                     "AND sr.team.id = :teamId ORDER BY sr.createdAt DESC")
       Optional<SlotReservation> findLatestReservation(@Param("tournamentId") Long tournamentId,
                     @Param("teamId") Long teamId);

       @Query("SELECT COUNT(sr) FROM SlotReservation sr WHERE sr.tournament.id = :tournamentId " +
                     "AND sr.status = 'CONFIRMED'")
       long countConfirmedReservations(@Param("tournamentId") Long tournamentId);
}
