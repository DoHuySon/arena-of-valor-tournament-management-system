package com.g96.base.util.validation;

import java.util.List;

import org.springframework.stereotype.Component;

import com.g96.base.enums.MatchFinishType;
import com.g96.base.enums.MatchStatus;
import com.g96.base.model.Match;
import com.g96.base.model.MatchRelation;
import com.g96.base.model.MatchSchedule;
import com.g96.base.repository.MatchRelationRepository;
import com.g96.base.repository.MatchScheduleRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class MatchOperationValidator {

    private final MatchRelationRepository matchRelationRepository;
    private final MatchScheduleRepository matchScheduleRepository;

    public void validateScore(Integer score) {
        if (score != null && score < 0) {
            throw new IllegalArgumentException("Score cannot be negative");
        }
    }

    public void validateFinishTypeConsistency(Match match) {
        MatchFinishType finishType = match.getFinishType();
        if (finishType == null) {
            return;
        }

        if (finishType == MatchFinishType.DOUBLE_FORFEIT) {
            if (match.getWinner() != null) {
                throw new IllegalStateException("DOUBLE_FORFEIT must not have a winner");
            }
            return;
        }

        if ((finishType == MatchFinishType.NORMAL
                || finishType == MatchFinishType.KNOCKOUT
                || finishType == MatchFinishType.BYE)
                && match.getWinner() == null) {
            throw new IllegalStateException(finishType.name() + " requires a winner");
        }
    }

    public void validateCanChangeWinner(Match match) {
        if (!canEditWinner(match)) {
            throw new IllegalStateException(
                    "Cannot change winner because parent matches have already started or finished");
        }
    }

    /**
     * Validate that match can have its result edited (for edit-result endpoint).
     * Throws IllegalStateException if validation fails.
     */
    public void validateCanEditResult(Match match) {
        if (match == null) {
            throw new IllegalArgumentException("Match cannot be null");
        }

        // Match phải finished
        if (match.getStatus() != MatchStatus.finished) {
            throw new IllegalStateException("Can only edit result of finished matches");
        }

        // Match kết thúc do hệ thống (BYE) thì không cho edit
        if (match.getFinishType() == MatchFinishType.BYE) {
            throw new IllegalStateException("Cannot edit result for auto-finished match (BYE)");
        }

        // Match kết thúc auto DOUBLE_FORFEIT thì không cho edit
        if (match.getFinishType() == MatchFinishType.DOUBLE_FORFEIT && isAutoDoubleForfeit(match)) {
            throw new IllegalStateException("Cannot edit result for auto-finished match (auto double forfeit)");
        }

        // Match cha không nằm trong trạng thái chặn
        if (hasAncestorBlockingEditResult(match)) {
            throw new IllegalStateException(
                    "Cannot edit result because parent matches are running or already finished (including BYE/auto-DF)");
        }
    }

    /**
     * Validate that the winner is one of the participating teams.
     */
    public void validateWinnerIsParticipatingTeam(Match match, Long winnerId) {
        if (winnerId == null) {
            return;
        }

        com.g96.base.model.TournamentRegistration teamA = match.getTeamA();
        com.g96.base.model.TournamentRegistration teamB = match.getTeamB();

        if ((teamA == null || !java.util.Objects.equals(teamA.getId(), winnerId))
                && (teamB == null || !java.util.Objects.equals(teamB.getId(), winnerId))) {
            throw new IllegalArgumentException("Winner must be one of the participating teams");
        }
    }

    /**
     * Validate that finishType BYE cannot be set manually via edit-result.
     */
    public void validateFinishTypeNotBye(MatchFinishType finishType) {
        if (finishType == MatchFinishType.BYE) {
            throw new IllegalArgumentException("Cannot set finishType BYE via edit-result");
        }
    }

    /**
     * Validate that NORMAL/KNOCKOUT finishType requires a winner.
     */
    public void validateFinishTypeRequiresWinner(MatchFinishType finishType, Long winnerId) {
        if ((finishType == MatchFinishType.NORMAL || finishType == MatchFinishType.KNOCKOUT)
                && winnerId == null) {
            throw new IllegalArgumentException(finishType.name() + " requires a winner");
        }
    }

    /**
     * Validate that winner cannot be assigned for a bye match.
     */
    public void validateNotByeMatch(Match match) {
        if (match.isBye()) {
            throw new IllegalArgumentException("Cannot assign winner for a bye match");
        }
    }

    /**
     * Validate that referee belongs to the same tournament as the match.
     */
    public void validateRefereeBelongsToTournament(com.g96.base.model.TournamentReferee referee, Match match) {
        if (referee == null) {
            return;
        }

        if (referee.getTournament() == null
                || match.getBracketRound() == null
                || match.getBracketRound().getBracket() == null
                || referee.getTournament().getId() == null
                || !referee.getTournament().getId()
                        .equals(match.getBracketRound().getBracket().getTournament().getId())) {
            throw new IllegalArgumentException("Referee does not belong to this tournament");
        }
    }

    /**
     * Validate that referee is active.
     */
    public void validateRefereeIsActive(com.g96.base.model.TournamentReferee referee) {
        if (referee != null && referee.getStatus() != com.g96.base.enums.TournamentRefereeStatus.ACTIVE) {
            throw new IllegalArgumentException("Referee is not active");
        }
    }

    /**
     * Validate finishType string is valid.
     */
    public MatchFinishType parseAndValidateFinishType(String finishTypeStr) {
        try {
            return MatchFinishType.valueOf(finishTypeStr);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid finishType: " + finishTypeStr);
        }
    }

    public boolean canEditResult(Match match) {
        if (match == null) {
            return false;
        }

        // Match hiện tại phải ở trạng thái finished
        if (match.getStatus() != MatchStatus.finished) {
            return false;
        }

        if (match.getFinishType() == MatchFinishType.BYE) {
            return false;
        }
        if (match.getFinishType() == MatchFinishType.DOUBLE_FORFEIT && isAutoDoubleForfeit(match)) {
            return false;
        }

        // Kiểm tra từng level với logic:
        // - running -> chặn
        // - finished với BYE -> chặn
        // - finished với DOUBLE_FORFEIT auto -> chặn
        // - finished các loại khác -> chặn
        // - pending/waiting -> tiếp tục duyệt lên
        if (hasAncestorBlockingEditResult(match)) {
            return false;
        }

        return true;
    }

    public boolean canEditWinner(Match match) {
        if (match == null) {
            return false;
        }
        if (match.isBye()) {
            return false;
        }
        if (match.getTeamA() == null || match.getTeamB() == null) {
            return false;
        }

        MatchStatus status = match.getStatus();

        // Cho phép chỉnh winner khi match đang running (force end)
        if (status == MatchStatus.running) {
            return true;
        }

        // Với pending / waiting / finished: chỉ cho nếu ancestor chưa running/finished
        if (status == MatchStatus.pending
                || status == MatchStatus.waiting
                || status == MatchStatus.finished
                || status == null) {
            return !hasAncestorRunningOrFinished(match);
        }

        // Các trạng thái khác (nếu có) mặc định không cho
        return false;
    }

    public boolean canEditScore(Match match) {
        if (match == null || match.isBye()) {
            return false;
        }
        MatchStatus status = match.getStatus();
        return status == MatchStatus.running
                || status == MatchStatus.finished;
    }

    public boolean canEditSchedule(Match match) {
        if (match == null || match.isBye()) {
            return false;
        }
        MatchStatus status = match.getStatus();
        return status == MatchStatus.pending
                || status == MatchStatus.waiting;
    }

    public boolean canEditScoreOnly(Match match) {
        if (match == null) {
            return false;
        }

        // Match phải ở trạng thái finished
        if (match.getStatus() != MatchStatus.finished) {
            return false;
        }

        if (!hasAncestorRunningOrFinished(match)) {
            return false;
        }

        return true;
    }

    public boolean canCheckIn(Match match) {
        if (match == null || match.getStatus() != MatchStatus.pending) {
            return false;
        }

        // Kiểm tra tournament status phải là ONGOING
        if (!isTournamentStatus(match, com.g96.base.enums.TournamentStatus.ONGOING)) {
            return false;
        }

        // Kiểm tra thời gian bắt đầu trận từ schedule
        Long scheduleVersionId = match.getBracketRound() != null
                && match.getBracketRound().getBracket() != null
                        ? match.getBracketRound().getBracket().getScheduleVersionId()
                        : null;

        if (scheduleVersionId != null) {
            MatchSchedule schedule = matchScheduleRepository
                    .findByMatch_IdAndScheduleVersion_Id(match.getId(), scheduleVersionId)
                    .orElse(null);

            if (schedule != null && schedule.getMatchDate() != null) {
                // Ngày hiện tại phải >= ngày bắt đầu trận
                return !java.time.LocalDate.now().isBefore(schedule.getMatchDate());
            }
        }

        return true;
    }

    public boolean canStartMatch(Match match) {
        return match != null
                && match.getStatus() == MatchStatus.pending
                && isTournamentStatus(match, com.g96.base.enums.TournamentStatus.ONGOING);
    }

    public boolean canUpdateScore(Match match) {
        return match != null
                && match.getStatus() == MatchStatus.running
                && isTournamentStatus(match, com.g96.base.enums.TournamentStatus.ONGOING);
    }

    public boolean canFinishMatch(Match match) {
        return match != null
                && match.getStatus() == MatchStatus.running
                && isTournamentStatus(match, com.g96.base.enums.TournamentStatus.ONGOING);
    }

    /**
     * Kiểm tra xem có match cha nào đang chặn việc edit result không.
     */
    public boolean hasAncestorBlockingEditResult(Match match) {
        if (match == null) {
            return false;
        }

        // Hàng đợi duyệt lên trên cây match
        java.util.Queue<Match> queue = new java.util.ArrayDeque<>();
        queue.add(match);

        // Bỏ qua chính nó, chỉ quan tâm ancestor
        boolean isRoot = true;

        while (!queue.isEmpty()) {
            Match current = queue.poll();
            if (current == null) {
                continue;
            }

            if (!isRoot) {
                // Kiểm tra status của ancestor
                MatchStatus status = current.getStatus();

                // Nếu ancestor đang running → chặn ngay
                if (status == MatchStatus.running) {
                    return true;
                }

                // Nếu ancestor đã finished
                if (status == MatchStatus.finished) {
                    MatchFinishType finishType = current.getFinishType();
                    // finished với BYE -> chặn
                    if (finishType == MatchFinishType.BYE) {
                        return true;
                    }
                    // finished với DOUBLE_FORFEIT và auto -> chặn
                    if (finishType == MatchFinishType.DOUBLE_FORFEIT && isAutoDoubleForfeit(current)) {
                        return true;
                    }
                    // finished các loại khác -> chặn
                    return true;
                }

                // Nếu ancestor vẫn pending/waiting → tiếp tục duyệt lên
            }

            isRoot = false;

            // Tìm các quan hệ mà current là child để duyệt lên parent
            List<MatchRelation> relations = matchRelationRepository.findByChildMatch_Id(current.getId());
            for (MatchRelation relation : relations) {
                Match parent = relation.getParentMatch();
                if (parent != null) {
                    queue.add(parent);
                }
            }
        }

        // Duyệt hết tất cả ancestor mà không có gì chặn → cho phép edit
        return false;
    }

    /**
     * Xác định match DOUBLE_FORFEIT có phải do hệ thống (auto) không.
     */
    public boolean isAutoDoubleForfeit(Match match) {
        if (match == null || match.getFinishType() != MatchFinishType.DOUBLE_FORFEIT) {
            return false;
        }
        if (match.getWinner() != null) {
            return false;
        }

        // Không có đội nào ở slot parent -> coi là auto
        if (match.getTeamA() == null && match.getTeamB() == null) {
            return true;
        }

        // Kiểm tra child: cần đủ 2 child đều DOUBLE_FORFEIT + winner null
        List<MatchRelation> relations = matchRelationRepository.findByParentMatch_Id(match.getId());
        if (relations == null) {
            return false;
        }

        int doubleForfeitChildren = 0;
        for (MatchRelation rel : relations) {
            Match child = rel.getChildMatch();
            if (child != null
                    && child.getStatus() == MatchStatus.finished
                    && child.getFinishType() == MatchFinishType.DOUBLE_FORFEIT
                    && child.getWinner() == null) {
                doubleForfeitChildren++;
            }
        }

        return doubleForfeitChildren >= 2;
    }

    public boolean hasAncestorRunningOrFinished(Match match) {
        if (match == null) {
            return false;
        }
        // Hàng đợi duyệt lên trên cây match
        java.util.Queue<Match> queue = new java.util.ArrayDeque<>();
        queue.add(match);

        // Bỏ qua chính nó, chỉ quan tâm ancestor
        boolean isRoot = true;

        while (!queue.isEmpty()) {
            Match current = queue.poll();
            if (current == null) {
                continue;
            }

            if (!isRoot) {
                MatchStatus status = current.getStatus();
                if (status == MatchStatus.running || status == MatchStatus.finished) {
                    return true;
                }
            }

            isRoot = false;

            // Tìm các quan hệ mà current là child để duyệt lên parent
            List<MatchRelation> relations = matchRelationRepository.findByChildMatch_Id(current.getId());
            for (MatchRelation relation : relations) {
                Match parent = relation.getParentMatch();
                if (parent != null) {
                    queue.add(parent);
                }
            }
        }
        return false;
    }

    public boolean isTournamentStatus(Match match, com.g96.base.enums.TournamentStatus... statuses) {
        com.g96.base.enums.TournamentStatus tournamentStatus = getTournamentStatus(match);
        if (tournamentStatus == null) {
            return false;
        }
        for (com.g96.base.enums.TournamentStatus status : statuses) {
            if (tournamentStatus == status) {
                return true;
            }
        }
        return false;
    }

    public com.g96.base.enums.TournamentStatus getTournamentStatus(Match match) {
        com.g96.base.model.Tournament tournament = getTournament(match);
        return tournament != null ? tournament.getStatus() : null;
    }

    public com.g96.base.model.Tournament getTournament(Match match) {
        if (match == null
                || match.getBracketRound() == null
                || match.getBracketRound().getBracket() == null) {
            return null;
        }
        return match.getBracketRound().getBracket().getTournament();
    }
}
