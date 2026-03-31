package com.g96.base.repository;

import com.g96.base.model.TeamCheckIn;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TeamCheckInRepository extends JpaRepository<TeamCheckIn, Long> {
    
    Optional<TeamCheckIn> findByRegistrationId(Long registrationId);
    
    List<TeamCheckIn> findByTournamentId(Long tournamentId);
    
    List<TeamCheckIn> findByCheckInStatus(String checkInStatus);
    
    List<TeamCheckIn> findByTournamentIdAndCheckInStatus(Long tournamentId, String checkInStatus);
    
    boolean existsByRegistrationId(Long registrationId);
}
