package com.g96.base.service.Impl;

import com.g96.base.dto.referee.CheckInTeamRequest;
import com.g96.base.dto.referee.DisqualifyTeamRequest;
import com.g96.base.dto.referee.TeamCheckInDTO;
import com.g96.base.enums.AuditAction;
import com.g96.base.enums.CheckInStatus;
import com.g96.base.enums.MatchFinishType;
import com.g96.base.enums.MatchStatus;
import com.g96.base.model.*;
import com.g96.base.repository.*;
import com.g96.base.service.IMatchAuditLogService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TeamCheckInService {
    
    private static final Logger log = LoggerFactory.getLogger(TeamCheckInService.class);
    
    private final TeamCheckInRepository checkInRepository;
    private final TournamentRegistrationRepository registrationRepository;
    private final TournamentRefereeRepository refereeRepository;
    private final UserRepository userRepository;
    private final TournamentRosterRepository rosterRepository;
    private final EntityManager entityManager;
    private final MatchScheduleRepository matchScheduleRepository;
    private final MatchRepository matchRepository;
    private final IMatchAuditLogService auditLogService;
    
    private Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getPrincipal() == null) {
            throw new RuntimeException("User not authenticated");
        }
        
        Object principal = authentication.getPrincipal();
        
        // Nếu principal là User object
        if (principal instanceof User) {
            return ((User) principal).getId();
        }
        
        // Nếu principal là JWT token (OAuth2)
        if (principal instanceof Jwt) {
            Jwt jwt = (Jwt) principal;
            String email = jwt.getClaim("email");
            if (email == null) {
                email = jwt.getSubject(); // Fallback to subject if email claim not found
            }
            User user = userRepository.findByEmail(email);
            if (user == null) {
                throw new RuntimeException("User not found: " + email);
            }
            return user.getId();
        }
        
        // Nếu principal là username (String), cần query từ database
        if (principal instanceof String) {
            String email = (String) principal;
            User user = userRepository.findByEmail(email);
            if (user == null) {
                throw new RuntimeException("User not found: " + email);
            }
            return user.getId();
        }
        
        throw new RuntimeException("User not authenticated - unknown principal type: " + principal.getClass().getName());
    }
    
    @Transactional(readOnly = true)
    public List<TeamCheckInDTO> getTeamsForCheckIn() {
        Long refereeId = getCurrentUserId();
        
        // Get all tournaments this referee is assigned to
        List<TournamentReferee> refereeAssignments = refereeRepository.findByTournamentId(null);
        List<Long> tournamentIds = refereeAssignments.stream()
                .filter(ref -> ref.getUser().getId() == refereeId)
                .map(ref -> ref.getTournament().getId())
                .distinct()
                .collect(Collectors.toList());
        
        // Get all registrations for these tournaments
        List<TournamentRegistration> registrations = tournamentIds.stream()
                .flatMap(tid -> registrationRepository.findByTournamentId(tid).stream())
                .collect(Collectors.toList());
        
        return registrations.stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }
    
    private TeamCheckInDTO mapToDTO(TournamentRegistration registration) {
        TeamCheckInDTO dto = new TeamCheckInDTO();
        dto.setRegistrationId(registration.getId());
        dto.setTeamId(registration.getTeam().getId());
        dto.setTeamName(registration.getTeamName());
        dto.setTeamLogo(registration.getTeam().getLogoUrl());
        dto.setTournamentId(registration.getTournament().getId());
        dto.setTournamentTitle(registration.getTournament().getTitle());
        dto.setRegistrationStatus(registration.getStatus().toString());
        
        // Count team members
        int memberCount = rosterRepository.countByRegistrationId(registration.getId());
        dto.setMemberCount(memberCount);
        
        // Get check-in status
        checkInRepository.findByRegistrationId(registration.getId())
                .ifPresent(checkIn -> {
                    dto.setCheckInStatus(checkIn.getCheckInStatus().name());
                    dto.setCheckInTime(checkIn.getCheckInTime());
                    dto.setCheckInBy(checkIn.getCheckInByUser() != null ? checkIn.getCheckInByUser().getId() : null);
                    dto.setDisqualifyReason(checkIn.getDisqualifyReason());
                    
                    if (checkIn.getCheckInByUser() != null) {
                        dto.setCheckInByName(checkIn.getCheckInByUser().getUsername());
                    }
                });
        
        if (dto.getCheckInStatus() == null) {
            dto.setCheckInStatus(CheckInStatus.PENDING.name());
        }
        
        return dto;
    }
    
    @Transactional
    public TeamCheckInDTO checkInTeam(CheckInTeamRequest request) {
        Long refereeId = getCurrentUserId();
        
        log.info("=== CHECK-IN REQUEST: RegistrationID={}, MatchID={} ===", request.getRegistrationId(), request.getMatchId());
        
        // Verify registration exists - Use eager fetch to avoid lazy loading issues
        TournamentRegistration registration = registrationRepository
                .findByIdWithTeamAndCreator(request.getRegistrationId())
                .orElseThrow(() -> new RuntimeException("Registration not found"));
        
        log.info("Found Registration: ID={}, TeamID={}, TeamName={}", 
                registration.getId(), registration.getTeam().getId(), registration.getTeamName());
        
        // Validate check-in time window (1 hour before earliest match start)
        if (request.getMatchId() != null) {
            MatchSchedule schedule = matchScheduleRepository.findByMatch_Id(request.getMatchId())
                    .orElseThrow(() -> new RuntimeException("Match schedule not found"));
            
            LocalDate matchDate = schedule.getMatchDate();
            LocalTime startTime = schedule.getStartTime();
            
            if (matchDate != null && startTime != null) {
                LocalDateTime now = LocalDateTime.now();
                LocalDate today = now.toLocalDate();
                Long teamId = registration.getTeam().getId();
                
                // Get all matches for this team on the same date (exclude bye matches)
                List<MatchSchedule> teamMatchesOnDate = matchScheduleRepository.findAll().stream()
                    .filter(s -> s.getMatchDate() != null && s.getMatchDate().equals(matchDate))
                    .filter(s -> {
                        Match match = s.getMatch();
                        // Loại trừ trận bye (is_bye = true)
                        if (match == null || match.isBye()) {
                            return false;
                        }
                        return ((match.getTeamA() != null && match.getTeamA().getTeam() != null && match.getTeamA().getTeam().getId().equals(teamId)) ||
                                (match.getTeamB() != null && match.getTeamB().getTeam() != null && match.getTeamB().getTeam().getId().equals(teamId)));
                    })
                    .sorted((s1, s2) -> s1.getStartTime().compareTo(s2.getStartTime()))
                    .collect(Collectors.toList());
                
                if (!teamMatchesOnDate.isEmpty()) {
                    MatchSchedule earliestMatch = teamMatchesOnDate.get(0);
                    LocalDateTime earliestMatchStartTime = LocalDateTime.of(earliestMatch.getMatchDate(), earliestMatch.getStartTime());
                    
                    // Check if team already checked in for today
                    boolean alreadyCheckedInToday = checkInRepository.findByRegistrationId(request.getRegistrationId())
                        .map(checkIn -> {
                            if (checkIn.getCheckInStatus() == CheckInStatus.CHECKED_IN && checkIn.getCheckInTime() != null) {
                                LocalDate checkInDate = checkIn.getCheckInTime().toLocalDate();
                                return checkInDate.equals(matchDate);
                            }
                            return false;
                        })
                        .orElse(false);
                    
                    if (alreadyCheckedInToday) {
                        // Already checked in for first match today, no need to check in again
                        throw new RuntimeException("Đội đã check-in cho trận đầu tiên trong ngày. Các trận tiếp theo không cần check-in nữa");
                    }
                    
                    // Only allow check-in for the earliest match
                    if (!schedule.getId().equals(earliestMatch.getId())) {
                        throw new RuntimeException("Chỉ có thể check-in cho trận đấu đầu tiên trong ngày (trận lúc " + 
                            earliestMatch.getStartTime() + "). Sau khi check-in trận đầu, các trận tiếp theo không cần check-in");
                    }
                    
                    // Validate check-in time: 
                    // - For past dates: allow check-in anytime
                    // - For today and future dates: allow check-in from 1 hour before match onwards (no upper limit)
                    if (matchDate.isBefore(today)) {
                        // Past date: allow check-in anytime without time restriction
                        log.info("Check-in for past date: matchDate={}, allowing check-in without time restriction", matchDate);
                    } else {
                        // Today or future date: check if at least 1 hour before match start
                        LocalDateTime checkInWindowStart = earliestMatchStartTime.minusHours(1);
                        
                        log.info("Check-in validation for today/future date: now={}, matchDate={}, windowStart={}, earliestMatchStart={}", 
                            now, matchDate, checkInWindowStart, earliestMatchStartTime);
                        
                        if (now.isBefore(checkInWindowStart)) {
                            throw new RuntimeException("Chưa đến giờ check-in. Chỉ có thể check-in từ 1 tiếng trước giờ bắt đầu trận đấu đầu tiên (từ " + 
                                checkInWindowStart.toLocalTime() + " trở đi, ngày " + matchDate + ")");
                        }
                        // No upper time limit - allow check-in even after match starts or in the future
                        log.info("Check-in allowed: current time is after check-in window start");
                    }
                }
            }
        }
        
        // Create or update check-in record
        TeamCheckIn checkIn = checkInRepository.findByRegistrationId(request.getRegistrationId())
                .orElse(new TeamCheckIn());
        
        boolean isNew = checkIn.getId() == null;
        log.info("Check-in record {} for registration ID: {}", isNew ? "creating" : "updating", request.getRegistrationId());
        
        checkIn.setRegistration(registration);
        checkIn.setTeam(registration.getTeam());
        checkIn.setTournament(registration.getTournament());
        checkIn.setCheckInStatus(CheckInStatus.CHECKED_IN);
        checkIn.setCheckInTime(LocalDateTime.now());
        checkIn.setCheckInByUser(userRepository.findById(refereeId).orElse(null));
        checkIn.setDisqualifyReason(null);
        
        log.info("Saving check-in: RegistrationID={}, TeamID={}, Status={}", 
                registration.getId(), registration.getTeam().getId(), CheckInStatus.CHECKED_IN);
        
        TeamCheckIn savedCheckIn = checkInRepository.saveAndFlush(checkIn);
        
        log.info("Check-in saved successfully: ID={}, Status={}, Time={}", 
                savedCheckIn.getId(), savedCheckIn.getCheckInStatus(), savedCheckIn.getCheckInTime());
        
        // Create audit log for check-in
        if (request.getMatchId() != null) {
            try {
                String description = String.format("Check-in: Đội %s đã check-in", registration.getTeamName());
                auditLogService.createLog(request.getMatchId(), refereeId, AuditAction.REPORT_ISSUE, description);
            } catch (Exception e) {
                log.error("Failed to create audit log for check-in: {}", e.getMessage());
            }
        }
        
        // Build DTO trực tiếp từ data hiện tại thay vì query lại
        TeamCheckInDTO dto = new TeamCheckInDTO();
        dto.setRegistrationId(registration.getId());
        dto.setTeamId(registration.getTeam().getId());
        dto.setTeamName(registration.getTeamName());
        dto.setTeamLogo(registration.getTeam().getLogoUrl());
        dto.setTournamentId(registration.getTournament().getId());
        dto.setTournamentTitle(registration.getTournament().getTitle());
        dto.setRegistrationStatus(registration.getStatus().toString());
        dto.setMemberCount(rosterRepository.countByRegistrationId(registration.getId()));
        dto.setCheckInStatus(savedCheckIn.getCheckInStatus().name());
        dto.setCheckInTime(savedCheckIn.getCheckInTime());
        dto.setCheckInBy(savedCheckIn.getCheckInByUser() != null ? savedCheckIn.getCheckInByUser().getId() : null);
        dto.setDisqualifyReason(savedCheckIn.getDisqualifyReason());
        
        // Get referee name
        if (savedCheckIn.getCheckInByUser() != null) {
            dto.setCheckInByName(savedCheckIn.getCheckInByUser().getUsername());
        }
        
        return dto;
    }
    
    @Transactional
    public TeamCheckInDTO disqualifyTeam(DisqualifyTeamRequest request) {
        Long refereeId = getCurrentUserId();
        
        // Verify registration exists - Use eager fetch to avoid lazy loading issues
        TournamentRegistration registration = registrationRepository
                .findByIdWithTeamAndCreator(request.getRegistrationId())
                .orElseThrow(() -> new RuntimeException("Registration not found"));
        
        // Validate check-in time window (1 hour before match start)
        if (request.getMatchId() != null) {
            MatchSchedule schedule = matchScheduleRepository.findByMatch_Id(request.getMatchId())
                    .orElseThrow(() -> new RuntimeException("Match schedule not found"));
            
            LocalDate matchDate = schedule.getMatchDate();
            LocalTime startTime = schedule.getStartTime();
            
            if (matchDate != null && startTime != null) {
                LocalDateTime matchStartDateTime = LocalDateTime.of(matchDate, startTime);
                LocalDateTime now = LocalDateTime.now();
                LocalDateTime checkInWindowStart = matchStartDateTime.minusHours(1);
                
                if (now.isBefore(checkInWindowStart)) {
                    throw new RuntimeException("Chưa đến giờ check-in. Chỉ có thể thực hiện trong vòng 1 tiếng trước giờ bắt đầu trận đấu");
                }
                
                if (now.isAfter(matchStartDateTime)) {
                    throw new RuntimeException("Đã quá giờ bắt đầu trận đấu");
                }
            }
        }
        
        // Validate check-in time window (1 hour before match start)
        if (request.getMatchId() != null) {
            MatchSchedule schedule = matchScheduleRepository.findByMatch_Id(request.getMatchId())
                    .orElseThrow(() -> new RuntimeException("Match schedule not found"));
            
            LocalDate matchDate = schedule.getMatchDate();
            LocalTime startTime = schedule.getStartTime();
            
            if (matchDate != null && startTime != null) {
                LocalDateTime matchStartDateTime = LocalDateTime.of(matchDate, startTime);
                LocalDateTime now = LocalDateTime.now();
                LocalDateTime checkInWindowStart = matchStartDateTime.minusHours(1);
                
                log.info("Check-in validation: now={}, windowStart={}, matchStart={}", now, checkInWindowStart, matchStartDateTime);
                
                if (now.isBefore(checkInWindowStart)) {
                    throw new RuntimeException("Chưa đến giờ check-in. Chỉ có thể check-in trong vòng 1 tiếng trước giờ bắt đầu trận đấu");
                }
                
                if (now.isAfter(matchStartDateTime)) {
                    throw new RuntimeException("Đã quá giờ bắt đầu trận đấu. Không thể check-in");
                }
            }
        }
        
        // Create or update check-in record
        TeamCheckIn checkIn = checkInRepository.findByRegistrationId(request.getRegistrationId())
                .orElse(new TeamCheckIn());
        
        log.info("Disqualifying team: RegistrationID={}, Reason={}", request.getRegistrationId(), request.getReason());
        
        checkIn.setRegistration(registration);
        checkIn.setTeam(registration.getTeam());
        checkIn.setTournament(registration.getTournament());
        checkIn.setCheckInStatus(CheckInStatus.DISQUALIFIED);
        checkIn.setCheckInTime(LocalDateTime.now());
        checkIn.setCheckInByUser(userRepository.findById(refereeId).orElse(null));
        checkIn.setDisqualifyReason(request.getReason());
        
        TeamCheckIn savedCheckIn = checkInRepository.saveAndFlush(checkIn);
        
        log.info("Team disqualified successfully: ID={}, Status={}", savedCheckIn.getId(), savedCheckIn.getCheckInStatus());
        
        // Create audit log for disqualification
        if (request.getMatchId() != null) {
            try {
                String description = String.format("Loại đội: Đội %s bị loại", registration.getTeamName());
                auditLogService.createLog(request.getMatchId(), refereeId, AuditAction.REPORT_ISSUE, 
                        description, request.getReason());
            } catch (Exception e) {
                log.error("Failed to create audit log for disqualification: {}", e.getMessage());
            }
        }
        
        // Note: Manual finish required - referee will finish match with 2-0 score for winner
        
        // Build DTO trực tiếp từ data hiện tại thay vì query lại
        TeamCheckInDTO dto = new TeamCheckInDTO();
        dto.setRegistrationId(registration.getId());
        dto.setTeamId(registration.getTeam().getId());
        dto.setTeamName(registration.getTeamName());
        dto.setTeamLogo(registration.getTeam().getLogoUrl());
        dto.setTournamentId(registration.getTournament().getId());
        dto.setTournamentTitle(registration.getTournament().getTitle());
        dto.setRegistrationStatus(registration.getStatus().toString());
        dto.setMemberCount(rosterRepository.countByRegistrationId(registration.getId()));
        dto.setCheckInStatus(savedCheckIn.getCheckInStatus().name());
        dto.setCheckInTime(savedCheckIn.getCheckInTime());
        dto.setCheckInBy(savedCheckIn.getCheckInByUser() != null ? savedCheckIn.getCheckInByUser().getId() : null);
        dto.setDisqualifyReason(savedCheckIn.getDisqualifyReason());
        
        // Get referee name
        if (savedCheckIn.getCheckInByUser() != null) {
            dto.setCheckInByName(savedCheckIn.getCheckInByUser().getUsername());
        }
        
        return dto;
    }
}
