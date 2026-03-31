package com.g96.base.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.g96.base.dto.MatchAuditLogDTO;
import com.g96.base.enums.AuditAction;
import com.g96.base.model.Report;
import com.g96.base.model.User;

public interface IMatchAuditLogService {

        MatchAuditLogDTO createLog(Long matchId, User user, AuditAction action,
                        String actionDescription, String reason, Report report);

        MatchAuditLogDTO createLog(Long matchId, Long userId, AuditAction action, String actionDescription);

        MatchAuditLogDTO createLog(Long matchId, Long userId, AuditAction action,
                        String actionDescription, String reason);

        MatchAuditLogDTO createLog(Long matchId, Long userId, AuditAction action,
                        String actionDescription, String reason, Long reportId);

        MatchAuditLogDTO createLog(Long matchId, AuditAction action, String actionDescription);

        MatchAuditLogDTO createLog(Long matchId, AuditAction action, String actionDescription, String reason);

        MatchAuditLogDTO createLog(Long matchId, AuditAction action, String actionDescription,
                        String reason, Long reportId);

        MatchAuditLogDTO createLog(Long matchId, AuditAction action, String actionDescription,
                        String reason, Long reportId, Long matchResultId);

        MatchAuditLogDTO createLog(Long matchId, Long userId, AuditAction action,
                        String actionDescription, String reason, Long reportId, Long matchResultId);

        List<MatchAuditLogDTO> getLogsByMatchId(Long matchId);

        Page<MatchAuditLogDTO> getLogsByMatchId(Long matchId, Pageable pageable);

        List<MatchAuditLogDTO> getLogsByUserId(Long userId);

        Page<MatchAuditLogDTO> getLogsByUserId(Long userId, Pageable pageable);

        List<MatchAuditLogDTO> getLogsByMatchIdWithFilters(Long matchId, AuditAction action,
                        Long userId, LocalDateTime startDate,
                        LocalDateTime endDate);

        Page<MatchAuditLogDTO> getLogsByMatchIdWithFilters(Long matchId, AuditAction action,
                        Long userId, LocalDateTime startDate,
                        LocalDateTime endDate, Pageable pageable);

        List<MatchAuditLogDTO> getLogsByTournamentIdWithFilters(Long tournamentId, AuditAction action,
                        Long userId, LocalDateTime startDate,
                        LocalDateTime endDate);

        MatchAuditLogDTO getLogById(Long logId);
}
