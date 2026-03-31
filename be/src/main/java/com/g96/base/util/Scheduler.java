package com.g96.base.util;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.enums.AutoPublishStatus;
import com.g96.base.enums.CheckInStatus;
import com.g96.base.enums.InviteStatus;
import com.g96.base.enums.RequestStatus;
import com.g96.base.enums.TournamentStatus;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Ban;
import com.g96.base.model.Ban.BanStatus;
import com.g96.base.model.Bracket;
import com.g96.base.model.JoinTeamRequest;
import com.g96.base.model.Match;
import com.g96.base.model.MatchSchedule;
import com.g96.base.model.Report;
import com.g96.base.model.TeamInvite;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentInvitation;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegistration.RegistrationStatus;
import com.g96.base.model.TournamentRoster;
import com.g96.base.model.Transaction;
import com.g96.base.model.Transaction.TransactionStatus;
import com.g96.base.repository.BanRepository;
import com.g96.base.repository.BracketRepository;
import com.g96.base.repository.JoinTeamRequestRepository;
import com.g96.base.repository.MatchScheduleRepository;
import com.g96.base.repository.ReportRepository;
import com.g96.base.repository.TeamCheckInRepository;
import com.g96.base.repository.TeamInviteRepository;
import com.g96.base.repository.TournamentInvitationRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.repository.TransactionRepository;
import com.g96.base.service.IBracketService;
import com.g96.base.service.IBracketWebSocketService;
import com.g96.base.service.IMailService;
import com.g96.base.service.IMatchWebSocketService;
import com.g96.base.service.INotificationService;
import com.g96.base.service.IScheduleService;
import com.g96.base.service.ITournamentRefereeService;
import com.g96.base.service.Impl.PaymentService;
import com.g96.base.service.Impl.RefundService;
import com.g96.base.service.Impl.SlotReservationService;
import com.g96.base.service.Impl.TournamentRosterService;
import com.g96.base.util.validation.MatchValidation;

import vn.payos.PayOS;
import vn.payos.model.v2.paymentRequests.PaymentLink;

@Component
public class Scheduler {
    private static final Logger log = LoggerFactory.getLogger(Scheduler.class);
    private final TransactionRepository transactionRepository;
    private final RefundService refundService;
    private final JoinTeamRequestRepository joinTeamRequestRepository;
    private final SlotReservationService slotReservationService;
    private final TournamentRepository tournamentRepository;
    private final ITournamentRefereeService tournamentRefereeService;
    private final BracketRepository bracketRepository;
    private final IBracketService bracketService;
    private final IScheduleService scheduleService;
    private final IBracketWebSocketService bracketWebSocketService;
    private final MatchScheduleRepository matchScheduleRepository;
    private final TeamCheckInRepository teamCheckInRepository;
    private final ReportRepository reportRepository;
    private final TournamentRosterRepository tournamentRosterRepository;
    private final IMatchWebSocketService matchWebSocketService;
    private final TeamInviteRepository teamInviteRepository;
    private final TournamentInvitationRepository tournamentInvitationRepository;
    private final BanRepository banRepository;
    private final INotificationService notificationService;
    private final IMailService mailService;
    private final PayOS payOS;
    private final TournamentRosterService tournamentRosterService;
    private final TournamentRegistrationRepository tournamentRegistrationRepository;
    private static final int MAX_RETRY_COUNT = 3;

    public Scheduler(TransactionRepository transactionRepository,
            RefundService refundService,
            JoinTeamRequestRepository joinTeamRequestRepository,
            SlotReservationService slotReservationService,
            TournamentRepository tournamentRepository,
            ITournamentRefereeService tournamentRefereeService,
            BracketRepository bracketRepository,
            IBracketService bracketService,
            IScheduleService scheduleService,
            IBracketWebSocketService bracketWebSocketService,
            MatchScheduleRepository matchScheduleRepository,
            TeamCheckInRepository teamCheckInRepository,
            ReportRepository reportRepository,
            TournamentRosterRepository tournamentRosterRepository,
            IMatchWebSocketService matchWebSocketService,
            TeamInviteRepository teamInviteRepository,
            TournamentInvitationRepository tournamentInvitationRepository,
            BanRepository banRepository,
            INotificationService notificationService,
            IMailService mailService,
            PayOS payOS,
            TournamentRosterService tournamentRosterService,
            TournamentRegistrationRepository tournamentRegistrationRepository) {
        this.transactionRepository = transactionRepository;
        this.refundService = refundService;
        this.joinTeamRequestRepository = joinTeamRequestRepository;
        this.slotReservationService = slotReservationService;
        this.tournamentRepository = tournamentRepository;
        this.tournamentRefereeService = tournamentRefereeService;
        this.bracketRepository = bracketRepository;
        this.bracketService = bracketService;
        this.scheduleService = scheduleService;
        this.bracketWebSocketService = bracketWebSocketService;
        this.matchScheduleRepository = matchScheduleRepository;
        this.teamCheckInRepository = teamCheckInRepository;
        this.reportRepository = reportRepository;
        this.tournamentRosterRepository = tournamentRosterRepository;
        this.matchWebSocketService = matchWebSocketService;
        this.teamInviteRepository = teamInviteRepository;
        this.tournamentInvitationRepository = tournamentInvitationRepository;
        this.banRepository = banRepository;
        this.notificationService = notificationService;
        this.mailService = mailService;
        this.payOS = payOS;
        this.tournamentRosterService = tournamentRosterService;
        this.tournamentRegistrationRepository = tournamentRegistrationRepository;
    }

    // Run every minute
    @Scheduled(fixedDelay = 60_000)
    @Transactional
    public void handleTransactions() {
        List<TransactionStatus> statuses = new ArrayList<>();
        statuses.add(TransactionStatus.PENDING);

        List<Transaction> pendingTransactions = transactionRepository.findAllByStatusIn(statuses);

        for (Transaction t : pendingTransactions) {
            try {
                PaymentLink info = payOS.paymentRequests().get(t.getOrderCode());

                if (info == null) {
                    continue;
                }
                if(info.getAmount() != t.getAmount()) {
                    t.setDescription("Số tiền không khớp giữa PayOS và hệ thống, PayOS: " + info.getAmount() + ", Hệ thống: " + t.getAmount());
                    transactionRepository.save(t);
                    continue;
                }

                switch (info.getStatus()) {
                    case PAID:

                        t.setStatus(TransactionStatus.SUCCESS);
                        // Lấy payDate từ PayOS transactions, fallback về LocalDateTime.now()
                        LocalDateTime payDate = LocalDateTime.now();
                        if (info.getTransactions() != null && !info.getTransactions().isEmpty()) {
                            String transactionDateTime = info.getTransactions().get(0).getTransactionDateTime();
                            if (transactionDateTime != null && !transactionDateTime.isEmpty()) {
                                payDate = LocalDateTime.parse(transactionDateTime,
                                        PaymentService.PAYOS_DATE_TIME_FORMATTER);
                            }
                        }
                        t.setPayDate(payDate);
                        transactionRepository.save(t);

                        TournamentRegistration registration = t.getTournamentRegistration();
                        if (registration.getStatus() != RegistrationStatus.CONFIRMED) {
                            tournamentRosterService.finalizeRoster(
                                    registration.getTournament().getId(),
                                    registration.getTeam().getId());
                            registration.setStatus(RegistrationStatus.CONFIRMED);
                            tournamentRegistrationRepository.save(registration);

                            slotReservationService.confirmReservation(t.getOrderCode());
                            log.info("[Reconciliation] SUCCESS - orderCode={}, tournamentId={}, teamId={}",
                                    t.getOrderCode(), registration.getTournament().getId(),
                                    registration.getTeam().getId());
                        }
                        break;
                    case EXPIRED:
                        t.setStatus(TransactionStatus.EXPIRED);
                        transactionRepository.save(t);
                        slotReservationService.cancelReservation(t.getOrderCode());
                        log.info("[Reconciliation] EXPIRED - orderCode={}", t.getOrderCode());
                        break;
                    case CANCELLED:
                        t.setStatus(TransactionStatus.CANCELLED);
                        transactionRepository.save(t);
                        slotReservationService.cancelReservation(t.getOrderCode());
                        log.info("[Reconciliation] CANCELLED - orderCode={}", t.getOrderCode());
                        break;
                    default:
                        // PENDING - không làm gì, đợi webhook hoặc lần check sau
                        break;
                }
            } catch (Exception e) {
                log.error("[Reconciliation] Error checking orderCode={}: {}", t.getOrderCode(), e.getMessage());
            }
        }
    }

    /**
     * Retry refund transactions bị FAILED
     * Chạy mỗi 30 phút
     */
    @Scheduled(cron = "0 */30 * * * ?")
    @Transactional
    public void retryFailedRefunds() {
        LocalDateTime last24Hours = LocalDateTime.now().minusHours(24);

        List<Transaction> failedRefunds = transactionRepository
                .findFailedRefundsForRetry(last24Hours, MAX_RETRY_COUNT);

        if (failedRefunds.isEmpty()) {
            return;
        }

        for (Transaction refundTxn : failedRefunds) {
            try {
                refundService.retryRefund(refundTxn);
            } catch (Exception e) {
                log.error("Retry job failed for transaction {}: {}", refundTxn.getId(), e.getMessage());
            }
        }
    }

    /**
     * Tự động chuyển status của JoinTeamRequest từ PENDING sang EXPIRED
     * Chạy mỗi 5 phút
     */
    @Scheduled(cron = "0 */5 * * * ?")
    @Transactional
    public void expireJoinTeamRequests() {
        LocalDateTime now = LocalDateTime.now();
        List<JoinTeamRequest> expiredRequests = joinTeamRequestRepository
                .findByStatusAndExpiredAtBefore(RequestStatus.PENDING, now);

        if (expiredRequests.isEmpty()) {
            return;
        }

        for (JoinTeamRequest request : expiredRequests) {
            request.setStatus(RequestStatus.EXPIRED);
        }

        joinTeamRequestRepository.saveAll(expiredRequests);
    }

    @Scheduled(cron = "0 */2 * * * ?")
    @Transactional
    public void cleanupExpiredSlotReservations() {
        try {
            slotReservationService.cleanupExpiredReservations();
        } catch (Exception e) {
            log.error("Error cleaning up expired slot reservations: {}", e.getMessage(), e);
        }
    }

    /**
     * Tự động chuyển trạng thái giải đấu theo thời gian
     * Chạy mỗi 5 phút
     */
    @Scheduled(cron = "0 */5 * * * ?")
    @Transactional
    public void autoUpdateTournamentStatus() {
        try {
            LocalDateTime now = LocalDateTime.now();
            LocalDate today = now.toLocalDate();

            // 1. PLANNING -> UPCOMING (khi đến publishDate)
            List<Tournament> planningToUpcoming = tournamentRepository.findAll().stream()
                    .filter(t -> t.getStatus() == TournamentStatus.PLANNING
                            && t.getPublishDate() != null
                            && !t.getPublishDate().toLocalDate().isAfter(today))
                    .collect(java.util.stream.Collectors.toList());

            for (Tournament tournament : planningToUpcoming) {
                tournament.setStatus(TournamentStatus.UPCOMING);
                tournamentRepository.save(tournament);
                log.info("Auto-updated tournament {} from PLANNING to UPCOMING", tournament.getId());
            }

            // 2. UPCOMING -> REGISTRATION_OPEN (khi đến registrationOpenDate)
            List<Tournament> upcomingToOpen = tournamentRepository.findAll().stream()
                    .filter(t -> t.getStatus() == TournamentStatus.UPCOMING
                            && t.getRegistrationOpenDate() != null
                            && !t.getRegistrationOpenDate().toLocalDate().isAfter(today))
                    .collect(java.util.stream.Collectors.toList());

            for (Tournament tournament : upcomingToOpen) {
                tournament.setStatus(TournamentStatus.REGISTRATION_OPEN);
                tournamentRepository.save(tournament);
                log.info("Auto-updated tournament {} from UPCOMING to REGISTRATION_OPEN", tournament.getId());
            }

            // 3. REGISTRATION_OPEN -> REGISTRATION_CLOSE (khi đến registrationCloseDate)
            List<Tournament> openToClose = tournamentRepository.findAll().stream()
                    .filter(t -> t.getStatus() == TournamentStatus.REGISTRATION_OPEN
                            && t.getRegistrationCloseDate() != null
                            && !t.getRegistrationCloseDate().toLocalDate().isAfter(today))
                    .collect(java.util.stream.Collectors.toList());

            for (Tournament tournament : openToClose) {
                tournament.setStatus(TournamentStatus.REGISTRATION_CLOSE);
                tournamentRepository.save(tournament);
                log.info("Auto-updated tournament {} from REGISTRATION_OPEN to REGISTRATION_CLOSE", tournament.getId());
            }

            // 4. ONGOING -> FINISHED (khi đến endDate)
            List<Tournament> ongoingToFinished = tournamentRepository
                    .findByStatusAndEndDateBefore(TournamentStatus.ONGOING, today);

            for (Tournament tournament : ongoingToFinished) {
                tournament.setStatus(TournamentStatus.FINISHED);
                tournamentRepository.save(tournament);

                // Disable tất cả referees
                tournamentRefereeService.disableRefereesOnTournamentFinish(tournament.getId());
                log.info("Auto-updated tournament {} from ONGOING to FINISHED", tournament.getId());
            }

        } catch (Exception e) {
            log.error("Error in autoUpdateTournamentStatus scheduler: {}", e.getMessage(), e);
        }
    }

    /**
     * Tự động publish bracket và schedule theo lịch
     */
    @Scheduled(cron = "0 */2 * * * ?")
    @Transactional
    public void autoPublishBracketsAndSchedules() {
        LocalDateTime now = LocalDateTime.now();
        processBracketAutoPublishes(now);
        processScheduleAutoPublishes(now);
    }

    private void processBracketAutoPublishes(LocalDateTime now) {
        List<Bracket> targets = bracketRepository
                .findByIsBracketPublishedFalseAndBracketAutoPublishAtIsNotNullAndBracketAutoPublishAtBefore(now);

        if (targets.isEmpty()) {
            return;
        }

        for (Bracket bracket : targets) {
            Long tournamentId = bracket.getTournament().getId();
            Long bracketId = bracket.getId();

            try {
                if (bracket.getBracketVersionId() == null) {
                    throw new IllegalStateException("Bracket version ID is not set for auto publish");
                }

                bracketService.publishBracket(tournamentId, bracket.getBracketVersionId());

                bracket = bracketRepository.findById(bracketId)
                        .orElseThrow(() -> new NotFoundException("Bracket not found with ID: " + bracketId));

                bracketWebSocketService.broadcastBracketAutoPublish(
                        tournamentId,
                        bracket,
                        "SUCCESS",
                        "Bracket đã được tự động công bố thành công");
            } catch (Exception ex) {
                log.error("Auto publish bracket failed for tournament {}: {}", tournamentId,
                        ex.getMessage(), ex);

                bracket = bracketRepository.findById(bracketId)
                        .orElse(bracket);

                bracket.setLastBracketAutoPublishAttemptAt(now);
                bracket.setBracketAutoPublishStatus(AutoPublishStatus.FAILED);
                bracket.setBracketAutoPublishMessage(ex.getMessage());
                bracketRepository.save(bracket);

                bracketWebSocketService.broadcastBracketAutoPublish(
                        tournamentId,
                        bracket,
                        "FAILED",
                        ex.getMessage());
            }
        }
    }

    private void processScheduleAutoPublishes(LocalDateTime now) {
        List<Bracket> targets = bracketRepository
                .findByIsSchedulePublishedFalseAndScheduleAutoPublishAtIsNotNullAndScheduleAutoPublishAtBefore(now);

        if (targets.isEmpty()) {
            return;
        }

        for (Bracket bracket : targets) {
            Long tournamentId = bracket.getTournament().getId();
            Long bracketId = bracket.getId();

            try {
                Long scheduleVersionId = bracket.getScheduleVersionId();
                if (scheduleVersionId == null) {
                    throw new IllegalStateException("No schedule version ID set for auto publish");
                }

                scheduleService.publishSchedule(tournamentId, scheduleVersionId);

                bracket = bracketRepository.findById(bracketId)
                        .orElseThrow(() -> new NotFoundException("Bracket not found with ID: " + bracketId));

                bracketWebSocketService.broadcastScheduleAutoPublish(
                        tournamentId,
                        bracket,
                        "SUCCESS",
                        "Lịch đấu đã được tự động công bố thành công");
            } catch (Exception ex) {
                log.error("Auto publish schedule failed for tournament {}: {}", tournamentId,
                        ex.getMessage(), ex);

                bracket = bracketRepository.findById(bracketId)
                        .orElse(bracket);

                bracket.setLastScheduleAutoPublishAttemptAt(now);
                bracket.setScheduleAutoPublishStatus(AutoPublishStatus.FAILED);
                bracket.setScheduleAutoPublishMessage(ex.getMessage());
                bracketRepository.save(bracket);

                bracketWebSocketService.broadcastScheduleAutoPublish(
                        tournamentId,
                        bracket,
                        "FAILED",
                        ex.getMessage());
            }
        }
    }

    /**
     * Kiểm tra tất cả các vấn đề của matches và broadcast một lần duy nhất.
     * Bao gồm: overdue warnings, report errors, và các check khác trong tương lai.
     * Chỉ check các tournament đang ONGOING và các match schedules thuộc phiên bản
     * published.
     * Chạy mỗi 2 phút.
     */
    @Scheduled(cron = "0 */2 * * * ?")
    @Transactional(readOnly = true)
    public void checkMatchesAndBroadcast() {
        LocalDateTime now = LocalDateTime.now();

        // Chỉ lấy schedules của tournament ONGOING và thuộc schedule version published
        List<MatchSchedule> schedules = matchScheduleRepository.findPublishedSchedulesForOngoingTournaments();
        if (schedules.isEmpty()) {
            return;
        }

        for (MatchSchedule schedule : schedules) {
            Match match = schedule.getMatch();

            // Validate match
            if (!isValidMatch(match)) {
                continue;
            }

            Long tournamentId = match.getBracketRound().getBracket().getTournament().getId();

            List<String> warnings = new ArrayList<>();
            List<String> errors = new ArrayList<>();

            MatchValidation.validateAll(
                    match,
                    schedule,
                    now,
                    reportRepository,
                    teamCheckInRepository,
                    warnings,
                    errors);

            if (!warnings.isEmpty() || !errors.isEmpty()) {
                matchWebSocketService.broadcastMatchUpdate(tournamentId, match, warnings, errors);
            }
        }
    }

    /**
     * Kiểm tra xem match có hợp lệ để check không (không phải bye, có đầy đủ thông
     * tin bracket/tournament).
     */
    private boolean isValidMatch(Match match) {
        return match != null
                && !match.isBye()
                && match.getBracketRound() != null
                && match.getBracketRound().getBracket() != null
                && match.getBracketRound().getBracket().getTournament() != null;
    }

    /**
     * Reset check-in status cho các team có trận trong ngày mới
     * Chạy lúc 00:01 mỗi ngày
     */
    @Scheduled(cron = "0 1 0 * * ?")
    @Transactional
    public void resetDailyCheckInStatus() {
        try {
            java.time.LocalDate today = java.time.LocalDate.now();

            // Lấy tất cả match schedules trong ngày hôm nay
            List<MatchSchedule> todaySchedules = matchScheduleRepository.findAll().stream()
                    .filter(s -> s.getMatchDate() != null && s.getMatchDate().equals(today))
                    .collect(java.util.stream.Collectors.toList());

            log.info("Found {} match schedules for today: {}", todaySchedules.size(), today);

            if (todaySchedules.isEmpty()) {
                return;
            }

            // Lấy team IDs có trận hôm nay (từ bảng teams, không phải registration IDs)
            // Lấy TẤT CẢ teams có match hôm nay, bất kể status của match
            java.util.Set<Long> teamIdsWithMatchesToday = new java.util.HashSet<>();
            java.util.Set<Long> registrationIdsWithMatchesToday = new java.util.HashSet<>();

            for (MatchSchedule schedule : todaySchedules) {
                Match match = schedule.getMatch();
                if (match == null)
                    continue;

                log.info("Processing match ID: {} with schedule date: {}, status: {}",
                        match.getId(), schedule.getMatchDate(), match.getStatus());

                // Lấy TẤT CẢ teams có match hôm nay (không filter theo status)
                // Vì mỗi ngày mới = phải check-in lại, bất kể match cũ đã finished hay chưa
                if (match.getTeamA() != null) {
                    registrationIdsWithMatchesToday.add(match.getTeamA().getId());
                    if (match.getTeamA().getTeam() != null) {
                        Long teamId = match.getTeamA().getTeam().getId();
                        teamIdsWithMatchesToday.add(teamId);
                        log.info("  Team A - Registration ID: {}, Team ID: {}, Team Name: {}",
                                match.getTeamA().getId(), teamId, match.getTeamA().getTeamName());
                    }
                }
                if (match.getTeamB() != null) {
                    registrationIdsWithMatchesToday.add(match.getTeamB().getId());
                    if (match.getTeamB().getTeam() != null) {
                        Long teamId = match.getTeamB().getTeam().getId();
                        teamIdsWithMatchesToday.add(teamId);
                        log.info("  Team B - Registration ID: {}, Team ID: {}, Team Name: {}",
                                match.getTeamB().getId(), teamId, match.getTeamB().getTeamName());
                    }
                }
            }

            log.info("Team IDs with matches today: {}", teamIdsWithMatchesToday);
            log.info("Registration IDs with matches today: {}", registrationIdsWithMatchesToday);

            // Reset check-in status về PENDING cho các team có trận hôm nay
            // Trừ những team bị DISQUALIFIED (giữ nguyên)
            List<com.g96.base.model.TeamCheckIn> allCheckIns = teamCheckInRepository.findAll();

            log.info("Total check-in records in database: {}", allCheckIns.size());

            for (com.g96.base.model.TeamCheckIn checkIn : allCheckIns) {
                Long teamId = checkIn.getTeam() != null ? checkIn.getTeam().getId() : null;
                Long registrationId = checkIn.getRegistration() != null ? checkIn.getRegistration().getId() : null;
                log.info("Checking check-in record: ID={}, RegistrationID={}, TeamID={}, Status={}",
                        checkIn.getId(), registrationId, teamId, checkIn.getCheckInStatus());

                // Chỉ reset nếu team có trận hôm nay VÀ không bị disqualified
                if (teamId != null
                        && teamIdsWithMatchesToday.contains(teamId)
                        && !CheckInStatus.DISQUALIFIED.equals(checkIn.getCheckInStatus())) {

                    log.info("  -> RESETTING check-in for Team ID: {} (Registration ID: {})",
                            teamId, registrationId);

                    // Reset về PENDING để hiển thị "Đang chờ"
                    checkIn.setCheckInStatus(CheckInStatus.PENDING);
                    checkIn.setCheckInTime(null);
                    checkIn.setCheckInByUser(null);
                    teamCheckInRepository.save(checkIn);
                }
            }

            // Lấy tất cả user IDs trong các team có trận hôm nay
            java.util.Set<Long> userIdsInTeamsWithMatchesToday = new java.util.HashSet<>();
            for (Long teamId : teamIdsWithMatchesToday) {
                List<TournamentRoster> rosters = tournamentRosterRepository.findByTeamId(teamId);
                for (TournamentRoster roster : rosters) {
                    if (roster.getUser() != null) {
                        userIdsInTeamsWithMatchesToday.add(roster.getUser().getId());
                    }
                }
            }

            log.info("Found {} users in teams with matches today", userIdsInTeamsWithMatchesToday.size());

            // Xóa các report bị REJECTED của các user này
            for (Long userId : userIdsInTeamsWithMatchesToday) {
                List<Report> rejectedReports = reportRepository.findByUserId(userId).stream()
                        .filter(r -> r.getStatus() == Report.ReportStatus.TOURNAMENT_LEADER_REJECTED)
                        .collect(java.util.stream.Collectors.toList());

                if (!rejectedReports.isEmpty()) {
                    reportRepository.deleteAll(rejectedReports);
                    log.info("Deleted {} rejected reports for user {}", rejectedReports.size(), userId);
                }
            }

            log.info("===== END RESET DAILY CHECK-IN STATUS =====");

        } catch (Exception e) {
            log.error("Error resetting daily check-in status: {}", e.getMessage(), e);
        }
    }

    /*
     * Tự động cập nhật status của các lời mời đã hết hạn
     * Chạy mỗi 10 phút để kiểm tra và cập nhật
     */
    @Scheduled(cron = "0 */10 * * * ?")
    @Transactional
    public void expireInvitations() {
        try {
            log.info("===== EXPIRE INVITATIONS SCHEDULER =====");
            LocalDateTime now = LocalDateTime.now();
            int teamInvitesExpired = 0;
            int tournamentInvitationsExpired = 0;

            // Xử lý TeamInvite hết hạn
            List<TeamInvite> pendingTeamInvites = teamInviteRepository.findAll().stream()
                    .filter(invite -> invite.getStatus() == InviteStatus.PENDING
                            && invite.getExpiredAt() != null
                            && invite.getExpiredAt().isBefore(now))
                    .collect(java.util.stream.Collectors.toList());

            for (TeamInvite invite : pendingTeamInvites) {
                invite.setStatus(InviteStatus.EXPIRED);
                teamInviteRepository.save(invite);
                teamInvitesExpired++;
            }

            // Xử lý TournamentInvitation hết hạn
            List<TournamentInvitation> pendingTournamentInvitations = tournamentInvitationRepository.findAll().stream()
                    .filter(invite -> invite.getStatus() == TournamentInvitation.InvitationStatus.PENDING
                            && invite.getExpiredDate() != null
                            && invite.getExpiredDate().isBefore(now))
                    .collect(java.util.stream.Collectors.toList());

            for (TournamentInvitation invite : pendingTournamentInvitations) {
                invite.setStatus(TournamentInvitation.InvitationStatus.EXPIRED);
                tournamentInvitationRepository.save(invite);
                tournamentInvitationsExpired++;
            }

            log.info("Expired {} TeamInvites and {} TournamentInvitations",
                    teamInvitesExpired, tournamentInvitationsExpired);
            log.info("===== END EXPIRE INVITATIONS SCHEDULER =====");

        } catch (Exception e) {
            log.error("Error expiring invitations: {}", e.getMessage(), e);
        }
    }

    /**
     * Tự động cập nhật status của các ban đã hết hạn và gửi thông báo
     * Chạy mỗi giờ để kiểm tra
     * Cron: 0 0 * * * * = Chạy vào phút 0 của mỗi giờ
     */
    @Scheduled(cron = "0 0 * * * *")
    @Transactional
    public void expireBans() {
        log.info("=== Running ban expiration check ===");

        LocalDateTime now = LocalDateTime.now();
        List<Ban> expiredBans = banRepository.findExpiredBans(now);

        if (expiredBans.isEmpty()) {
            log.info("No expired bans found.");
            return;
        }

        log.info("Found {} expired ban(s)", expiredBans.size());

        for (Ban ban : expiredBans) {
            try {
                log.info("Processing expired ban ID {} for user {}", ban.getId(), ban.getUser().getName());

                // Update ban status to EXPIRED
                ban.setStatus(BanStatus.EXPIRED);
                banRepository.save(ban);
                log.info("Updated ban status to EXPIRED for ban ID: {}", ban.getId());

                // Send notification and email
                sendExpirationNotifications(ban);

            } catch (Exception e) {
                log.error("Error processing ban ID {}: {}", ban.getId(), e.getMessage(), e);
                // Continue with other bans even if one fails
            }
        }

        log.info("=== Ban expiration check completed. {} bans expired ===", expiredBans.size());
    }

    /**
     * Gửi thông báo hệ thống và email khi ban hết hạn
     */
    private void sendExpirationNotifications(Ban ban) {
        String userName = ban.getUser().getName();
        String email = ban.getUser().getEmail();
        String tournamentLeaderName = ban.getCreatedBy() != null ? ban.getCreatedBy().getName() : "Hệ thống";

        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
        String expiredDate = ban.getExpireDate() != null ? ban.getExpireDate().format(formatter) : "N/A";

        // Send system notification
        try {
            Map<String, Object> variables = new HashMap<>();
            variables.put("userName", userName);
            variables.put("expiredDate", expiredDate);
            variables.put("tournamentLeaderName", tournamentLeaderName);

            Map<String, Object> notificationData = new HashMap<>();
            notificationData.put("banId", ban.getId());
            notificationData.put("expiredDate", expiredDate);
            notificationData.put("tournamentLeaderName", tournamentLeaderName);

            notificationService.send(
                    ban.getUser().getId(),
                    "BAN_EXPIRED",
                    variables,
                    notificationData,
                    "/user-profile",
                    false);
            log.info("System notification sent to: {}", userName);
        } catch (Exception e) {
            log.error("Failed to send system notification: {}", e.getMessage(), e);
        }

        // Send email notification
        try {
            Map<String, Object> emailVariables = new HashMap<>();
            emailVariables.put("userName", userName);
            emailVariables.put("expiredDate", expiredDate);
            emailVariables.put("tournamentLeaderName", tournamentLeaderName);

            mailService.sendTemplateEmail(
                    new String[] { email },
                    "Thông báo hết hạn cấm tham gia giải đấu",
                    "email/ban-expiration",
                    emailVariables,
                    null);
            log.info("Email notification sent to: {}", email);
        } catch (Exception e) {
            log.error("Failed to send email: {}", e.getMessage(), e);
        }
    }
}
