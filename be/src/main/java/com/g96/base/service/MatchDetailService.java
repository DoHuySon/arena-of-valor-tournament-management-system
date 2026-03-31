package com.g96.base.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.match.EditMatchResultPayload;
import com.g96.base.dto.match.MatchDetailDTO;
import com.g96.base.dto.match.MatchRefereeInfoDTO;
import com.g96.base.dto.match.MatchScheduleInfoDTO;
import com.g96.base.dto.match.MatchScheduleUpdateDTO;
import com.g96.base.dto.match.MatchTeamDetailDTO;
import com.g96.base.dto.match.MatchUpdateRequest;
import com.g96.base.enums.AuditAction;
import com.g96.base.service.IMatchAuditLogService;
import com.g96.base.service.IUserService;
import com.g96.base.enums.ChildPosition;
import com.g96.base.enums.MatchFinishType;
import com.g96.base.enums.MatchStatus;
import com.g96.base.enums.TournamentRefereeStatus;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Match;
import com.g96.base.model.MatchRelation;
import com.g96.base.model.MatchSchedule;
import com.g96.base.model.ScheduleVersion;
import com.g96.base.model.TournamentReferee;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.repository.MatchRelationRepository;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.MatchScheduleRepository;
import com.g96.base.repository.ReportRepository;
import com.g96.base.repository.ScheduleVersionRepository;
import com.g96.base.repository.TeamCheckInRepository;
import com.g96.base.repository.TournamentRefereeRepository;
import com.g96.base.util.validation.MatchOperationValidator;

import lombok.RequiredArgsConstructor;

/**
 * Service quản lý chi tiết trận đấu và các thao tác liên quan.
 * Cung cấp các chức năng: xem chi tiết, chỉnh sửa kết quả, cập nhật thông tin,
 * và tự động propagate winner lên bracket.
 */
@Service
@RequiredArgsConstructor
public class MatchDetailService {

    private final MatchRepository matchRepository;
    private final MatchScheduleRepository matchScheduleRepository;
    private final TournamentRefereeRepository tournamentRefereeRepository;
    private final ScheduleVersionRepository scheduleVersionRepository;
    private final MatchRelationRepository matchRelationRepository;
    private final ReportRepository reportRepository;
    private final TeamCheckInRepository teamCheckInRepository;
    private final IMatchWebSocketService matchWebSocketService;
    private final IMatchAuditLogService matchAuditLogService;
    private final IUserService userService;
    private final MatchOperationValidator matchOperationValidator;

    // ==================== API METHODS ====================

    /**
     * API: Lấy chi tiết đầy đủ của một trận đấu.
     * Trả về thông tin 2 đội, lịch thi đấu, trọng tài, trạng thái, quyền thao tác
     * và số report chưa đọc.
     * 
     * @param matchId ID của trận đấu
     * @return MatchDetailDTO chứa thông tin chi tiết
     * @throws NotFoundException nếu không tìm thấy trận đấu
     */
    @Transactional(readOnly = true)
    public MatchDetailDTO getMatchDetail(Long matchId) {
        return buildMatchDetail(matchId);
    }

    /**
     * API: Chỉnh sửa kết quả trận đấu (dành cho Tournament Leader).
     * Cho phép hiệu chỉnh điểm số, winner và finishType của trận đã kết thúc.
     * Lưu ý: Chỉ kiểm tra match cha khi đổi winner, không kiểm tra khi chỉ sửa điểm
     * số.
     * 
     * @param matchId ID của trận đấu
     * @param payload Dữ liệu chỉnh sửa (scoreA, scoreB, winnerId, finishType,
     *                reason)
     * @return MatchDetailDTO sau khi cập nhật
     * @throws IllegalArgumentException nếu payload null
     * @throws IllegalStateException    nếu không đủ quyền hoặc vi phạm quy tắc
     */
    @Transactional
    public MatchDetailDTO editMatchResult(Long matchId, EditMatchResultPayload payload) {
        if (payload == null) {
            throw new IllegalArgumentException("Request body is required");
        }

        Match match = findMatchWithAssociations(matchId);

        matchOperationValidator.validateCanEditResult(match);

        com.g96.base.model.User currentUser = userService.getAuthenticatedUser();
        if (currentUser.getRole() == null || !"TOURNAMENT_LEADER".equals(currentUser.getRole().getName())) {
            throw new IllegalStateException("Only Tournament Leaders can edit match results");
        }

        Integer oldScoreA = match.getScoreTeamA();
        Integer oldScoreB = match.getScoreTeamB();
        TournamentRegistration oldWinner = match.getWinner();
        MatchFinishType oldFinishType = match.getFinishType();

        if (payload.getScoreA() != null) {
            matchOperationValidator.validateScore(payload.getScoreA());
            match.setScoreTeamA(payload.getScoreA());
        }
        if (payload.getScoreB() != null) {
            matchOperationValidator.validateScore(payload.getScoreB());
            match.setScoreTeamB(payload.getScoreB());
        }

        if (payload.getFinishType() != null) {
            matchOperationValidator.validateFinishTypeNotBye(payload.getFinishType());
            match.setFinishType(payload.getFinishType());
            matchOperationValidator.validateFinishTypeConsistency(match);
        }

        boolean winnerWillChange = false;
        TournamentRegistration newWinner = null;

        if (payload.getFinishType() != null && payload.getFinishType() == MatchFinishType.DOUBLE_FORFEIT) {
            if (match.getWinner() != null) {
                winnerWillChange = true;
            }
            newWinner = null;
        } else if (payload.getWinnerId() != null) {
            matchOperationValidator.validateWinnerIsParticipatingTeam(match, payload.getWinnerId());
            TournamentRegistration teamA = match.getTeamA();
            TournamentRegistration teamB = match.getTeamB();
            newWinner = Objects.equals(teamA != null ? teamA.getId() : null,
                    payload.getWinnerId())
                            ? teamA
                            : teamB;

            if (match.getWinner() == null || !Objects.equals(match.getWinner().getId(), payload.getWinnerId())) {
                winnerWillChange = true;
            }
        } else if (payload.getFinishType() != null
                && (payload.getFinishType() == MatchFinishType.NORMAL
                        || payload.getFinishType() == MatchFinishType.KNOCKOUT)) {
            matchOperationValidator.validateFinishTypeRequiresWinner(payload.getFinishType(), payload.getWinnerId());
        }

        if (winnerWillChange) {
            matchOperationValidator.validateCanChangeWinner(match);
            match.setWinner(newWinner);
        }

        Long tournamentId = extractTournamentId(match);
        match.setUpdatedAt(LocalDateTime.now());
        matchRepository.save(match);

        String auditMessage = buildMatchChangeAuditMessage(
                oldScoreA, oldScoreB, oldWinner, oldFinishType,
                match.getScoreTeamA(), match.getScoreTeamB(), match.getWinner(), match.getFinishType());

        matchAuditLogService.createLog(
                matchId,
                AuditAction.EDIT_RESULT,
                auditMessage,
                payload.getReason());

        boolean winnerChanged = (oldWinner == null && match.getWinner() != null)
                || (oldWinner != null && match.getWinner() == null)
                || (oldWinner != null && match.getWinner() != null
                        && !Objects.equals(oldWinner.getId(), match.getWinner().getId()));
        boolean finishTypeChanged = (oldFinishType != match.getFinishType());

        if (winnerChanged || finishTypeChanged) {
            propagateWinnerToParents(match, tournamentId);
        }

        if (tournamentId != null) {
            matchWebSocketService.broadcastMatchUpdate(tournamentId, match);
        }

        return buildMatchDetail(matchId);
    }

    /**
     * API: Cập nhật thông tin trận đấu (đa năng).
     * Cho phép cập nhật điểm số, winner, trạng thái, lịch thi đấu, trọng tài và
     * finishType.
     * Quy tắc: chỉ kiểm tra match cha khi winner thay đổi, không kiểm tra khi chỉ
     * sửa điểm số.
     * Tự động tạo audit log nếu tournament đang ONGOING hoặc FINISHED.
     * 
     * @param matchId ID của trận đấu
     * @param request Dữ liệu cập nhật với các field optional
     * @return MatchDetailDTO sau khi cập nhật
     * @throws IllegalArgumentException nếu request null
     * @throws IllegalStateException    nếu vi phạm quy tắc kiểm tra
     */
    @Transactional
    public MatchDetailDTO updateMatch(Long matchId, MatchUpdateRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Request body is required");
        }

        Match match = findMatchWithAssociations(matchId);
        boolean winnerUpdated = false;
        boolean finishTypeUpdated = false;

        boolean needAuditLog = matchOperationValidator.isTournamentStatus(match,
                com.g96.base.enums.TournamentStatus.ONGOING,
                com.g96.base.enums.TournamentStatus.FINISHED);

        Integer oldScoreA = match.getScoreTeamA();
        Integer oldScoreB = match.getScoreTeamB();
        TournamentRegistration oldWinner = match.getWinner();
        MatchStatus oldStatus = match.getStatus();
        MatchFinishType oldFinishType = match.getFinishType();

        MatchSchedule oldSchedule = matchScheduleRepository.findByMatch_Id(match.getId()).orElse(null);
        java.time.LocalDate oldScheduleDate = oldSchedule != null ? oldSchedule.getMatchDate() : null;
        java.time.LocalTime oldScheduleTime = oldSchedule != null ? oldSchedule.getStartTime() : null;
        String oldScheduleLocation = oldSchedule != null ? oldSchedule.getLocation() : null;

        if (request.isScoreASet()) {
            if (!matchOperationValidator.canEditScore(match)) {
                throw new IllegalStateException("Cannot change score when match is not running or finished");
            }
            matchOperationValidator.validateScore(request.getScoreA());
            match.setScoreTeamA(request.getScoreA());
        }

        if (request.isScoreBSet()) {
            if (!matchOperationValidator.canEditScore(match)) {
                throw new IllegalStateException("Cannot change score when match is not running or finished");
            }
            matchOperationValidator.validateScore(request.getScoreB());
            match.setScoreTeamB(request.getScoreB());
        }

        if (request.isWinnerIdSet()) {
            TournamentRegistration currentWinner = match.getWinner();
            Long currentWinnerId = currentWinner != null ? currentWinner.getId() : null;

            if (!Objects.equals(currentWinnerId, request.getWinnerId())) {
                matchOperationValidator.validateCanChangeWinner(match);
            }
            winnerUpdated = applyWinnerUpdate(match, request.getWinnerId());
        }

        if (request.isStateSet() && request.getState() != null) {
            MatchStatus newStatus = MatchStatus.valueOf(request.getState());
            match.setStatus(newStatus);
        }

        if (request.isScheduleSet() && request.getSchedule() != null) {
            applyScheduleUpdate(match, request.getSchedule());
        }

        if (request.isTournamentRefereeIdSet()) {
            applyRefereeUpdate(match, request.getTournamentRefereeId());
        }

        if (request.isFinishTypeSet() && request.getFinishType() != null) {
            MatchFinishType finishType = matchOperationValidator.parseAndValidateFinishType(request.getFinishType());
            match.setFinishType(finishType);

            if (finishType == MatchFinishType.DOUBLE_FORFEIT) {
                match.setWinner(null);
                match.setStatus(MatchStatus.finished);
            }

            matchOperationValidator.validateFinishTypeConsistency(match);
            finishTypeUpdated = true;
        }

        Long tournamentId = extractTournamentId(match);

        match.setUpdatedAt(LocalDateTime.now());
        matchRepository.save(match);

        if (needAuditLog) {
            createUpdateMatchAuditLog(match, oldScoreA, oldScoreB, oldWinner, oldStatus, oldFinishType,
                    oldScheduleDate, oldScheduleTime, oldScheduleLocation, request, tournamentId);
        }

        if (winnerUpdated || finishTypeUpdated) {
            propagateWinnerToParents(match, tournamentId);
        }

        if (tournamentId != null) {
            matchWebSocketService.broadcastMatchUpdate(tournamentId, match);
        }

        return buildMatchDetail(matchId);
    }

    // ==================== HELPER METHODS ====================

    /**
     * Helper: Xây dựng MatchDetailDTO đầy đủ từ matchId.
     */
    private MatchDetailDTO buildMatchDetail(Long matchId) {
        Match match = findMatchWithAssociations(matchId);

        Long scheduleVersionId = null;
        if (match.getBracketRound() != null && match.getBracketRound().getBracket() != null) {
            scheduleVersionId = match.getBracketRound().getBracket().getScheduleVersionId();
        }

        MatchSchedule schedule = null;
        if (scheduleVersionId != null) {
            schedule = matchScheduleRepository.findByMatch_IdAndScheduleVersion_Id(matchId, scheduleVersionId)
                    .orElse(null);
        }

        Long unreadCount = reportRepository.countUnreadReportsByMatchId(matchId);
        Integer unreadReportCount = unreadCount != null ? unreadCount.intValue() : 0;

        return MatchDetailDTO.builder()
                .id(match.getId())
                .state(match.getStatus() != null ? match.getStatus().name() : null)
                .roundNumber(match.getBracketRound() != null ? match.getBracketRound().getRoundNumber() : null)
                .roundName(match.getBracketRound() != null ? match.getBracketRound().getName() : null)
                .teamA(buildTeam(match, true))
                .teamB(buildTeam(match, false))
                .winnerId(match.getWinner() != null ? match.getWinner().getId() : null)
                .schedule(buildScheduleInfo(schedule))
                .referee(buildRefereeInfo(match.getReferee()))
                .finishType(match.getFinishType())
                .permissions(buildPermissions(match))
                .unreadReportCount(unreadReportCount)
                .teamACheckedIn(isTeamCheckedIn(match.getTeamA()))
                .teamBCheckedIn(isTeamCheckedIn(match.getTeamB()))
                .build();
    }

    /**
     * Helper: Tìm Match kèm theo associations (teams, bracket, tournament).
     */
    private Match findMatchWithAssociations(Long matchId) {
        return matchRepository.findByIdWithDetails(matchId)
                .orElseThrow(() -> new NotFoundException("Match not found with id " + matchId));
    }

    /**
     * Helper: Xây dựng thông tin chi tiết của một đội trong trận đấu.
     */
    private MatchTeamDetailDTO buildTeam(Match match, boolean isTeamA) {
        TournamentRegistration registration = isTeamA ? match.getTeamA() : match.getTeamB();
        if (registration == null) {
            return null;
        }
        Long registrationId = registration.getId();
        Integer score = isTeamA ? match.getScoreTeamA() : match.getScoreTeamB();
        return MatchTeamDetailDTO.builder()
                .id(registrationId)
                .name(registration.getTeamName())
                .score(score)
                .registrationId(registrationId)
                .build();
    }

    /** Helper: Xây dựng thông tin lịch thi đấu. */
    private MatchScheduleInfoDTO buildScheduleInfo(MatchSchedule schedule) {
        if (schedule == null) {
            return MatchScheduleInfoDTO.builder().build();
        }
        return MatchScheduleInfoDTO.builder()
                .date(schedule.getMatchDate())
                .time(schedule.getStartTime())
                .location(schedule.getLocation())
                .build();
    }

    /** Helper: Xây dựng thông tin trọng tài. */
    private MatchRefereeInfoDTO buildRefereeInfo(TournamentReferee referee) {
        if (referee == null || referee.getUser() == null) {
            return null;
        }
        return MatchRefereeInfoDTO.builder()
                .id(referee.getId())
                .name(referee.getUser().getName())
                .phoneNumber(referee.getPhoneNumber())
                .build();
    }

    /** Helper: Xây dựng danh sách quyền thao tác trên trận đấu. */
    private MatchDetailDTO.PermissionsDTO buildPermissions(Match match) {
        return MatchDetailDTO.PermissionsDTO.builder()
                .canEditSchedule(matchOperationValidator.canEditSchedule(match))
                .canEditResult(matchOperationValidator.canEditResult(match))
                .canEditScoreOnly(matchOperationValidator.canEditScoreOnly(match))
                .canCheckIn(matchOperationValidator.canCheckIn(match))
                .canStartMatch(matchOperationValidator.canStartMatch(match))
                .canUpdateScore(matchOperationValidator.canUpdateScore(match))
                .canFinishMatch(matchOperationValidator.canFinishMatch(match))
                .build();
    }

    /**
     * Helper: Áp dụng thay đổi winner cho trận đấu.
     * 
     * @return true nếu winner đã thay đổi
     */
    private boolean applyWinnerUpdate(Match match, Long winnerId) {
        TournamentRegistration currentWinner = match.getWinner();
        if (winnerId == null) {
            if (currentWinner != null) {
                match.setWinner(null);
                return true;
            }
            return false;
        }

        matchOperationValidator.validateNotByeMatch(match);
        matchOperationValidator.validateWinnerIsParticipatingTeam(match, winnerId);

        if (currentWinner != null && Objects.equals(currentWinner.getId(), winnerId)) {
            return false;
        }

        TournamentRegistration teamA = match.getTeamA();
        TournamentRegistration teamB = match.getTeamB();
        TournamentRegistration newWinner = Objects.equals(teamA != null ? teamA.getId() : null, winnerId) ? teamA
                : teamB;
        match.setWinner(newWinner);
        match.setStatus(MatchStatus.finished);
        return true;
    }

    /** Helper: Áp dụng thay đổi lịch thi đấu. */
    private void applyScheduleUpdate(Match match, MatchScheduleUpdateDTO scheduleDto) {
        if (!scheduleDto.isDateSet() && !scheduleDto.isTimeSet() && !scheduleDto.isLocationSet()) {
            return;
        }
        MatchSchedule schedule = matchScheduleRepository.findByMatch_Id(match.getId())
                .orElseGet(() -> createSchedule(match));

        if (scheduleDto.isDateSet()) {
            schedule.setMatchDate(scheduleDto.getDate());
        }
        if (scheduleDto.isTimeSet()) {
            schedule.setStartTime(scheduleDto.getTime());
        }
        if (scheduleDto.isLocationSet()) {
            schedule.setLocation(scheduleDto.getLocation());
        }

        matchScheduleRepository.save(schedule);
    }

    /** Helper: Tạo mới MatchSchedule cho trận đấu chưa có lịch. */
    private MatchSchedule createSchedule(Match match) {
        if (match.getBracketRound() == null || match.getBracketRound().getBracket() == null) {
            throw new IllegalStateException("Match is not associated with a bracket");
        }
        Long scheduleVersionId = match.getBracketRound().getBracket().getScheduleVersionId();
        if (scheduleVersionId == null) {
            throw new IllegalStateException("Current schedule version is not configured for this bracket");
        }

        ScheduleVersion scheduleVersion = scheduleVersionRepository.findById(scheduleVersionId)
                .orElseThrow(() -> new NotFoundException(
                        "Schedule version not found with id " + scheduleVersionId));

        return MatchSchedule.builder()
                .match(match)
                .scheduleVersion(scheduleVersion)
                .build();
    }

    /** Helper: Áp dụng thay đổi trọng tài cho trận đấu. */
    private void applyRefereeUpdate(Match match, Long refereeId) {
        TournamentReferee newReferee = null;
        if (refereeId != null) {
            newReferee = tournamentRefereeRepository.findById(refereeId)
                    .orElseThrow(() -> new NotFoundException("Tournament referee not found with id " + refereeId));
            matchOperationValidator.validateRefereeBelongsToTournament(newReferee, match);
            matchOperationValidator.validateRefereeIsActive(newReferee);
        }

        match.setReferee(newReferee);
    }

    /**
     * Helper: Tự động propagate winner lên các match cha trong bracket.
     * Cập nhật teamA/teamB, xác định trạng thái match cha, xử lý
     * BYE/DOUBLE_FORFEIT,
     * và đệ quy propagate tiếp nếu match cha finished.
     */
    private void propagateWinnerToParents(Match child, Long tournamentId) {
        List<MatchRelation> relations = matchRelationRepository.findByChildMatch_Id(child.getId());

        if (relations == null || relations.isEmpty()) {
            return;
        }

        for (MatchRelation relation : relations) {
            Match parent = relation.getParentMatch();
            if (parent == null) {
                continue;
            }

            MatchRelation leftRel = matchRelationRepository
                    .findByParentMatch_IdAndChildPosition(parent.getId(), ChildPosition.LEFT)
                    .orElse(null);
            MatchRelation rightRel = matchRelationRepository
                    .findByParentMatch_IdAndChildPosition(parent.getId(), ChildPosition.RIGHT)
                    .orElse(null);

            Match leftChild = leftRel != null ? leftRel.getChildMatch() : null;
            Match rightChild = rightRel != null ? rightRel.getChildMatch() : null;

            Match finishedChild = child;
            boolean isLeftChild = (leftChild != null && leftChild.getId().equals(finishedChild.getId()));
            boolean isRightChild = (rightChild != null && rightChild.getId().equals(finishedChild.getId()));

            if (isLeftChild) {
                parent.setTeamA(leftChild.getWinner());
            } else if (isRightChild) {
                parent.setTeamB(rightChild.getWinner());
            }

            TournamentRegistration teamA = parent.getTeamA();
            TournamentRegistration teamB = parent.getTeamB();

            Match sibling = null;
            if (isLeftChild) {
                sibling = rightChild;
            } else if (isRightChild) {
                sibling = leftChild;
            }

            TournamentRegistration childWinner = finishedChild.getWinner();

            MatchStatus siblingStatus = sibling != null ? sibling.getStatus() : null;
            MatchFinishType siblingFinishType = sibling != null ? sibling.getFinishType() : null;
            TournamentRegistration siblingWinner = sibling != null ? sibling.getWinner() : null;

            boolean siblingFinished = sibling != null && siblingStatus == MatchStatus.finished;
            boolean siblingDoubleForfeit = sibling != null
                    && siblingStatus == MatchStatus.finished
                    && siblingFinishType == MatchFinishType.DOUBLE_FORFEIT
                    && siblingWinner == null;

            if (childWinner != null) {
                TournamentRegistration siblingSlotTeam;
                if (isLeftChild) {
                    siblingSlotTeam = teamB; // Slot bên phải
                } else if (isRightChild) {
                    siblingSlotTeam = teamA; // Slot bên trái
                } else {
                    siblingSlotTeam = null;
                }

                if (siblingSlotTeam != null) {
                    parent.setWinner(null);
                    if (parent.getStatus() == MatchStatus.waiting || parent.getStatus() == null) {
                        parent.setStatus(MatchStatus.pending);
                    }
                    parent.setFinishType(null);
                } else {
                    if (!siblingFinished) {
                        parent.setWinner(null);
                        if (parent.getStatus() == null) {
                            parent.setStatus(MatchStatus.waiting);
                        }
                        parent.setFinishType(null);
                    } else {
                        if (siblingDoubleForfeit) {
                            parent.setWinner(childWinner);
                            parent.setStatus(MatchStatus.finished);
                            parent.setFinishType(MatchFinishType.BYE);
                        } else if (siblingWinner != null) {
                            parent.setWinner(null);
                            if (parent.getStatus() == MatchStatus.waiting || parent.getStatus() == null) {
                                parent.setStatus(MatchStatus.pending);
                            }
                            parent.setFinishType(null);
                        } else {
                            parent.setWinner(null);
                            if (parent.getStatus() == null) {
                                parent.setStatus(MatchStatus.waiting);
                            }
                            parent.setFinishType(null);
                        }
                    }
                }
            } else {
                TournamentRegistration otherSlotTeam;
                if (isLeftChild) {
                    otherSlotTeam = teamB; // Slot bên phải
                } else if (isRightChild) {
                    otherSlotTeam = teamA; // Slot bên trái
                } else {
                    otherSlotTeam = null;
                }

                if (otherSlotTeam != null) {
                    parent.setWinner(null);
                    if (parent.getStatus() == MatchStatus.waiting || parent.getStatus() == null) {
                        parent.setStatus(MatchStatus.pending);
                    }
                    parent.setFinishType(null);
                } else {
                    if (sibling == null) {
                        parent.setWinner(null);
                        parent.setStatus(MatchStatus.finished);
                        parent.setFinishType(MatchFinishType.DOUBLE_FORFEIT);
                    } else if (!siblingFinished) {
                        parent.setWinner(null);
                        if (parent.getStatus() == null) {
                            parent.setStatus(MatchStatus.waiting);
                        }
                        parent.setFinishType(null);
                    } else {
                        if (siblingDoubleForfeit) {
                            parent.setWinner(null);
                            parent.setStatus(MatchStatus.finished);
                            parent.setFinishType(MatchFinishType.DOUBLE_FORFEIT);
                        } else if (siblingWinner != null) {
                            parent.setWinner(siblingWinner);
                            parent.setStatus(MatchStatus.finished);
                            parent.setFinishType(MatchFinishType.BYE);
                        } else {
                            parent.setWinner(null);
                            if (parent.getStatus() == null) {
                                parent.setStatus(MatchStatus.waiting);
                            }
                            parent.setFinishType(null);
                        }
                    }
                }
            }

            parent.setUpdatedAt(LocalDateTime.now());
            matchRepository.save(parent);

            if (tournamentId != null) {
                matchWebSocketService.broadcastMatchUpdate(tournamentId, parent);
            }

            if (parent.getStatus() == MatchStatus.finished) {
                propagateWinnerToParents(parent, tournamentId);
            }
        }
    }

    /** Helper: Lấy Tournament ID từ Match. */
    private Long extractTournamentId(Match match) {
        com.g96.base.model.Tournament tournament = matchOperationValidator.getTournament(match);
        return tournament != null ? tournament.getId() : null;
    }

    /**
     * Helper: Tạo audit log chi tiết cho updateMatch API.
     * Ghi lại tất cả thay đổi: lịch thi đấu, trạng thái, điểm số, winner,
     * finishType.
     */
    private void createUpdateMatchAuditLog(Match match, Integer oldScoreA, Integer oldScoreB,
            TournamentRegistration oldWinner, MatchStatus oldStatus, MatchFinishType oldFinishType,
            java.time.LocalDate oldScheduleDate, java.time.LocalTime oldScheduleTime, String oldScheduleLocation,
            MatchUpdateRequest request, Long tournamentId) {

        StringBuilder actionMessage = new StringBuilder();
        boolean hasChanges = false;

        if (request.isScheduleSet() && request.getSchedule() != null) {
            MatchSchedule currentSchedule = matchScheduleRepository.findByMatch_Id(match.getId()).orElse(null);
            if (currentSchedule != null) {
                boolean scheduleChanged = false;
                StringBuilder scheduleMsg = new StringBuilder();

                if (request.getSchedule().isDateSet() &&
                        !Objects.equals(oldScheduleDate, currentSchedule.getMatchDate())) {
                    if (scheduleMsg.length() > 0)
                        scheduleMsg.append(", ");
                    scheduleMsg.append(String.format("Ngày: %s → %s",
                            oldScheduleDate, currentSchedule.getMatchDate()));
                    scheduleChanged = true;
                }

                if (request.getSchedule().isTimeSet() &&
                        !Objects.equals(oldScheduleTime, currentSchedule.getStartTime())) {
                    if (scheduleMsg.length() > 0)
                        scheduleMsg.append(", ");
                    scheduleMsg.append(String.format("Giờ: %s → %s",
                            oldScheduleTime, currentSchedule.getStartTime()));
                    scheduleChanged = true;
                }

                if (request.getSchedule().isLocationSet() &&
                        !Objects.equals(oldScheduleLocation, currentSchedule.getLocation())) {
                    if (scheduleMsg.length() > 0)
                        scheduleMsg.append(", ");
                    scheduleMsg.append(String.format("Địa điểm: %s → %s",
                            oldScheduleLocation != null ? oldScheduleLocation : "Chưa có",
                            currentSchedule.getLocation() != null ? currentSchedule.getLocation() : "Chưa có"));
                    scheduleChanged = true;
                }

                if (scheduleChanged) {
                    if (actionMessage.length() > 0)
                        actionMessage.append("; ");
                    actionMessage.append("Lịch thi đấu: ").append(scheduleMsg.toString());
                    hasChanges = true;
                }
            }
        }

        if (request.isStateSet() && request.getState() != null) {
            MatchStatus newStatus = match.getStatus();
            if (oldStatus != newStatus) {
                if (actionMessage.length() > 0)
                    actionMessage.append("; ");
                actionMessage.append(String.format("Trạng thái thay đổi từ %s sang %s",
                        oldStatus, newStatus));
                hasChanges = true;
            }
        }

        boolean scoreChanged = false;
        if (request.isScoreASet() && !Objects.equals(oldScoreA, match.getScoreTeamA())) {
            if (actionMessage.length() > 0)
                actionMessage.append("; ");
            actionMessage.append(String.format("Điểm đội A thay đổi từ %s sang %s",
                    oldScoreA, match.getScoreTeamA()));
            hasChanges = true;
            scoreChanged = true;
        }

        if (request.isScoreBSet() && !Objects.equals(oldScoreB, match.getScoreTeamB())) {
            if (actionMessage.length() > 0)
                actionMessage.append("; ");
            actionMessage.append(String.format("Điểm đội B thay đổi từ %s sang %s",
                    oldScoreB, match.getScoreTeamB()));
            hasChanges = true;
            scoreChanged = true;
        }

        if (request.isWinnerIdSet()) {
            Long oldWinnerId = oldWinner != null ? oldWinner.getId() : null;
            Long newWinnerId = match.getWinner() != null ? match.getWinner().getId() : null;

            if (!Objects.equals(oldWinnerId, newWinnerId)) {
                if (actionMessage.length() > 0)
                    actionMessage.append("; ");
                actionMessage.append(String.format("Đội thắng thay đổi từ %s sang %s",
                        oldWinnerId != null ? "Đội " + oldWinnerId : "Không có",
                        newWinnerId != null ? "Đội " + newWinnerId : "Không có"));
                hasChanges = true;
            }
        }

        if (request.isFinishTypeSet() && request.getFinishType() != null) {
            if (!Objects.equals(oldFinishType, match.getFinishType())) {
                if (actionMessage.length() > 0)
                    actionMessage.append("; ");
                actionMessage.append(String.format("Hình thức kết thúc thay đổi từ %s sang %s",
                        oldFinishType, match.getFinishType()));
                hasChanges = true;
            }
        }

        if (hasChanges && tournamentId != null) {
            AuditAction action = AuditAction.EDIT_RESULT;

            if (request.isStateSet() && match.getStatus() == MatchStatus.running
                    && oldStatus == MatchStatus.pending) {
                action = AuditAction.MATCH_START;
            } else if (request.isStateSet() && match.getStatus() == MatchStatus.finished
                    && oldStatus == MatchStatus.running) {
                action = AuditAction.MATCH_FINISH;
            } else if (match.getStatus() == MatchStatus.finished && scoreChanged) {
                action = AuditAction.EDIT_RESULT;
            } else if (scoreChanged) {
                action = AuditAction.SCORE_UPDATE;
            }

            matchAuditLogService.createLog(
                    match.getId(),
                    action,
                    actionMessage.toString());
        }
    }

    /** Helper: Kiểm tra đội đã check-in chưa. */
    private boolean isTeamCheckedIn(TournamentRegistration registration) {
        if (registration == null || registration.getId() == null) {
            return false;
        }
        return teamCheckInRepository.findByRegistrationId(registration.getId())
                .map(checkIn -> checkIn.getCheckInStatus() == com.g96.base.enums.CheckInStatus.CHECKED_IN)
                .orElse(false);
    }

    /** Helper: Dịch FinishType sang tiếng Việt cho audit log. */
    private String translateFinishType(MatchFinishType finishType) {
        if (finishType == null) {
            return "Không xác định";
        }
        switch (finishType) {
            case NORMAL:
                return "Bình thường";
            case KNOCKOUT:
                return "Knock-out";
            case DOUBLE_FORFEIT:
                return "Cả hai xin thua";
            case BYE:
                return "Miễn đấu";
            default:
                return finishType.name();
        }
    }

    /**
     * Helper: Xây dựng message chi tiết cho audit log khi edit result.
     * 
     * @return Chuỗi mô tả các thay đổi (điểm số, winner, finishType)
     */
    private String buildMatchChangeAuditMessage(Integer oldScoreA, Integer oldScoreB,
            TournamentRegistration oldWinner, MatchFinishType oldFinishType,
            Integer newScoreA, Integer newScoreB,
            TournamentRegistration newWinner, MatchFinishType newFinishType) {

        StringBuilder sb = new StringBuilder();

        if (!Objects.equals(oldScoreA, newScoreA)) {
            sb.append(String.format("Điểm đội A: %s → %s; ",
                    oldScoreA != null ? oldScoreA : 0,
                    newScoreA != null ? newScoreA : 0));
        }

        if (!Objects.equals(oldScoreB, newScoreB)) {
            sb.append(String.format("Điểm đội B: %s → %s; ",
                    oldScoreB != null ? oldScoreB : 0,
                    newScoreB != null ? newScoreB : 0));
        }

        Long oldWinnerId = oldWinner != null ? oldWinner.getId() : null;
        Long newWinnerId = newWinner != null ? newWinner.getId() : null;
        if (!Objects.equals(oldWinnerId, newWinnerId)) {
            String oldName = oldWinner != null ? oldWinner.getTeamName() : "Không có";
            String newName = newWinner != null ? newWinner.getTeamName() : "Không có";
            sb.append(String.format("Đội thắng: %s → %s; ", oldName, newName));
        }

        if (oldFinishType != newFinishType) {
            sb.append(String.format("Hình thức: %s → %s; ",
                    translateFinishType(oldFinishType),
                    translateFinishType(newFinishType)));
        }

        return sb.length() > 0 ? sb.toString() : "Không có thay đổi";
    }
}