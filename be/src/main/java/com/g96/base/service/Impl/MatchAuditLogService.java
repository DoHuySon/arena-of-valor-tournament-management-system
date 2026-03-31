package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.MatchAuditLogDTO;
import com.g96.base.enums.AuditAction;
import com.g96.base.model.Match;
import com.g96.base.model.MatchAuditLog;
import com.g96.base.model.MatchResult;
import com.g96.base.model.Report;
import com.g96.base.model.User;
import com.g96.base.repository.MatchAuditLogRepository;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.MatchResultRepository;
import com.g96.base.repository.ReportRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IMatchAuditLogService;
import com.g96.base.service.IUserService;

@Service
public class MatchAuditLogService implements IMatchAuditLogService {

    @Autowired
    private MatchAuditLogRepository matchAuditLogRepository;

    @Autowired
    private MatchRepository matchRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ReportRepository reportRepository;

    @Autowired
    private MatchResultRepository matchResultRepository;

    @Autowired
    private IUserService userService;

    @Override
    @Transactional
    public MatchAuditLogDTO createLog(Long matchId, User user, AuditAction action,
            String actionDescription, String reason, Report report) {
        return createLog(matchId, user, action, actionDescription, reason, report, null);
    }

    private MatchAuditLogDTO createLog(Long matchId, User user, AuditAction action,
            String actionDescription, String reason, Report report, MatchResult matchResult) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new RuntimeException("Match not found with id: " + matchId));

        MatchAuditLog log = MatchAuditLog.builder()
                .match(match)
                .user(user)
                .actorName(user.getName())
                .actorRole(user.getRole() != null ? user.getRole().getName() : null)
                .action(action)
                .actionDescription(actionDescription)
                .reason(reason)
                .timestamp(LocalDateTime.now())
                .report(report)
                .matchResult(matchResult)
                .build();

        log = matchAuditLogRepository.save(log);
        return convertToDTO(log);
    }

    @Override
    @Transactional
    public MatchAuditLogDTO createLog(Long matchId, Long userId, AuditAction action, String actionDescription) {
        return createLog(matchId, userId, action, actionDescription, null, null);
    }

    @Override
    @Transactional
    public MatchAuditLogDTO createLog(Long matchId, Long userId, AuditAction action,
            String actionDescription, String reason) {
        return createLog(matchId, userId, action, actionDescription, reason, null);
    }

    @Override
    @Transactional
    public MatchAuditLogDTO createLog(Long matchId, Long userId, AuditAction action,
            String actionDescription, String reason, Long reportId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));

        Report report = null;
        if (reportId != null) {
            report = reportRepository.findById(reportId)
                    .orElseThrow(() -> new RuntimeException("Report not found with id: " + reportId));
        }

        return createLog(matchId, user, action, actionDescription, reason, report);
    }

    @Override
    @Transactional
    public MatchAuditLogDTO createLog(Long matchId, AuditAction action, String actionDescription) {
        User currentUser = userService.getAuthenticatedUser();
        return createLog(matchId, currentUser, action, actionDescription, null, null);
    }

    @Override
    @Transactional
    public MatchAuditLogDTO createLog(Long matchId, AuditAction action, String actionDescription, String reason) {
        User currentUser = userService.getAuthenticatedUser();
        return createLog(matchId, currentUser, action, actionDescription, reason, null);
    }

    @Override
    @Transactional
    public MatchAuditLogDTO createLog(Long matchId, AuditAction action, String actionDescription,
            String reason, Long reportId) {
        User currentUser = userService.getAuthenticatedUser();

        Report report = null;
        if (reportId != null) {
            report = reportRepository.findById(reportId)
                    .orElseThrow(() -> new RuntimeException("Report not found with id: " + reportId));
        }

        return createLog(matchId, currentUser, action, actionDescription, reason, report);
    }

    @Override
    @Transactional
    public MatchAuditLogDTO createLog(Long matchId, AuditAction action, String actionDescription,
            String reason, Long reportId, Long matchResultId) {
        User currentUser = userService.getAuthenticatedUser();

        Report report = null;
        if (reportId != null) {
            report = reportRepository.findById(reportId)
                    .orElseThrow(() -> new RuntimeException("Report not found with id: " + reportId));
        }

        MatchResult matchResult = null;
        if (matchResultId != null) {
            matchResult = matchResultRepository.findById(matchResultId)
                    .orElseThrow(() -> new RuntimeException("MatchResult not found with id: " + matchResultId));
        }

        return createLog(matchId, currentUser, action, actionDescription, reason, report, matchResult);
    }

    @Override
    @Transactional
    public MatchAuditLogDTO createLog(Long matchId, Long userId, AuditAction action,
            String actionDescription, String reason, Long reportId, Long matchResultId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));

        Report report = null;
        if (reportId != null) {
            report = reportRepository.findById(reportId)
                    .orElseThrow(() -> new RuntimeException("Report not found with id: " + reportId));
        }

        MatchResult matchResult = null;
        if (matchResultId != null) {
            matchResult = matchResultRepository.findById(matchResultId)
                    .orElseThrow(() -> new RuntimeException("MatchResult not found with id: " + matchResultId));
        }

        return createLog(matchId, user, action, actionDescription, reason, report, matchResult);
    }

    @Override
    public List<MatchAuditLogDTO> getLogsByMatchId(Long matchId) {
        List<MatchAuditLog> logs = matchAuditLogRepository.findByMatchIdOrderByTimestampDesc(matchId);
        return logs.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    public Page<MatchAuditLogDTO> getLogsByMatchId(Long matchId, Pageable pageable) {
        Page<MatchAuditLog> logs = matchAuditLogRepository.findByMatchIdOrderByTimestampDesc(matchId, pageable);
        return logs.map(this::convertToDTO);
    }

    @Override
    public List<MatchAuditLogDTO> getLogsByUserId(Long userId) {
        List<MatchAuditLog> logs = matchAuditLogRepository.findByUserIdOrderByTimestampDesc(userId);
        return logs.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    public Page<MatchAuditLogDTO> getLogsByUserId(Long userId, Pageable pageable) {
        Page<MatchAuditLog> logs = matchAuditLogRepository.findByUserIdOrderByTimestampDesc(userId, pageable);
        return logs.map(this::convertToDTO);
    }

    @Override
    public List<MatchAuditLogDTO> getLogsByMatchIdWithFilters(Long matchId, AuditAction action,
            Long userId, LocalDateTime startDate,
            LocalDateTime endDate) {
        List<MatchAuditLog> logs = matchAuditLogRepository.findByMatchIdWithFilters(
                matchId, action, userId, startDate, endDate);
        return logs.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    public Page<MatchAuditLogDTO> getLogsByMatchIdWithFilters(Long matchId, AuditAction action,
            Long userId, LocalDateTime startDate,
            LocalDateTime endDate, Pageable pageable) {
        Page<MatchAuditLog> logs = matchAuditLogRepository.findByMatchIdWithFilters(
                matchId, action, userId, startDate, endDate, pageable);
        return logs.map(this::convertToDTO);
    }

    @Override
    public List<MatchAuditLogDTO> getLogsByTournamentIdWithFilters(Long tournamentId, AuditAction action,
            Long userId, LocalDateTime startDate,
            LocalDateTime endDate) {
        List<MatchAuditLog> logs = matchAuditLogRepository.findByTournamentIdWithFilters(
                tournamentId, action, userId, startDate, endDate);
        return logs.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    public MatchAuditLogDTO getLogById(Long logId) {
        MatchAuditLog log = matchAuditLogRepository.findById(logId)
                .orElseThrow(() -> new RuntimeException("Match audit log not found with id: " + logId));
        return convertToDTO(log);
    }

    private MatchAuditLogDTO convertToDTO(MatchAuditLog log) {
        Match match = log.getMatch();
        User user = log.getUser();

        String matchInfo = buildMatchInfo(match);

        Long tournamentId = null;
        String tournamentTitle = null;
        if (match != null && match.getBracketRound() != null
                && match.getBracketRound().getBracket() != null
                && match.getBracketRound().getBracket().getTournament() != null) {
            tournamentId = match.getBracketRound().getBracket().getTournament().getId();
            tournamentTitle = match.getBracketRound().getBracket().getTournament().getTitle();
        }

        return MatchAuditLogDTO.builder()
                .id(log.getId())
                .matchId(match != null ? match.getId() : null)
                .matchInfo(matchInfo)
                .userId(user != null ? user.getId() : null)
                .userName(user != null ? user.getName() : null)
                .userAvatar(user != null ? user.getAvatarUrl() : null)
                .actorName(log.getActorName())
                .actorRole(log.getActorRole())
                .action(log.getAction())
                .actionDescription(log.getActionDescription())
                .reason(log.getReason())
                .timestamp(log.getTimestamp())
                .reportId(log.getReport() != null ? log.getReport().getId() : null)
                .matchResultId(log.getMatchResult() != null ? log.getMatchResult().getId() : null)
                .tournamentId(tournamentId)
                .tournamentTitle(tournamentTitle)
                .build();
    }

    private String buildMatchInfo(Match match) {
        if (match == null) {
            return null;
        }

        String teamAName = match.getTeamA() != null ? match.getTeamA().getTeamName() : "TBD";
        String teamBName = match.getTeamB() != null ? match.getTeamB().getTeamName() : "TBD";

        String roundInfo = "";
        if (match.getBracketRound() != null) {
            if (match.getBracketRound().getName() != null && !match.getBracketRound().getName().isEmpty()) {
                roundInfo = " - " + match.getBracketRound().getName();
            } else {
                roundInfo = " - Round " + match.getBracketRound().getRoundNumber();
            }
        }

        return teamAName + " vs " + teamBName + roundInfo;
    }
}
