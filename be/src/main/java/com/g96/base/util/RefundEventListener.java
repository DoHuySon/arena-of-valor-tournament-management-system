package com.g96.base.util;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.enums.TeamMemberRole;
import com.g96.base.model.Transaction;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegistration.RefundStatus;
import com.g96.base.model.User;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.service.INotificationService;
import com.g96.base.service.Impl.RefundService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class RefundEventListener {

    private final TournamentRegistrationRepository registrationRepository;
    private final TournamentRosterRepository rosterRepository;
    private final RefundService refundService;
    private final INotificationService notificationService;
    private RefundEventListener self; // Tự inject chính nó để gọi qua proxy

    @Autowired
    public void setSelf(@Lazy RefundEventListener self) {
        this.self = self;
    }

    /**
     * Xử lý khi tournament bị cancel (đánh dấu cần hoàn tiền và gửi thông báo)
     */
    @Async
    @EventListener
    public void handleTournamentCancellation(Events.TournamentCancelledEvent event) {
        log.info("Processing refund marking for tournament ID: {}", event.getTournamentId());

        List<TournamentRegistration> registrations = registrationRepository
                .findByTournamentIdAndStatus(
                        event.getTournamentId(),
                        TournamentRegistration.RegistrationStatus.CONFIRMED);

        log.info("Found {} registrations to mark for refund", registrations.size());

        for (TournamentRegistration registration : registrations) {
            self.processSingleRefundForCancellation(registration, event.getTournamentId());
        }

        log.info("Refund marking completed for tournament ID: {}", event.getTournamentId());
    }

    /**
     * Xử lý khi một registration tự hủy
     */
    @Async
    @EventListener
    public void handleRefundRequest(Events.RefundRequestedEvent event) {
        log.info("Processing single refund for registration ID: {}", event.getRegistrationId());

        self.processSingleRefundForRequest(event);
    }

    /**
     * Phương thức này có transaction riêng cho MỖI LẦN GỌI trong vòng lặp.
     * - Với giải có phí: Đánh dấu cần hoàn tiền và gửi thông báo cho người thanh
     * toán
     * - Với giải free: Chỉ gửi thông báo hủy giải cho leader
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void processSingleRefundForCancellation(TournamentRegistration registration, Long tournamentId) {
        try {
            String tournamentName = registration.getTournament().getTitle();
            String teamName = registration.getTeamName() != null ? registration.getTeamName()
                    : registration.getTeam().getName();

            // Check if tournament has registration fee
            Long registrationFee = registration.getTournament().getRegistrationFee();
            boolean isFreeTournament = registrationFee == null || registrationFee <= 0;

            if (isFreeTournament) {
                // FREE TOURNAMENT: Just send cancellation notification to roster leader
                User leader = findCurrentTeamLeader(registration);

                if (leader != null) {
                    Map<String, Object> vars = new HashMap<>();
                    vars.put("tournamentName", tournamentName);
                    vars.put("teamName", teamName);

                    Map<String, Object> data = new HashMap<>();
                    data.put("registrationId", registration.getId());
                    data.put("tournamentId", tournamentId);

                    notificationService.send(
                            leader.getId(),
                            "TOURNAMENT_CANCELLED", // Different notification type for free tournaments
                            vars,
                            data,
                            "/tournaments/" + tournamentId,
                            true // Force email
                    );

                    log.info("Sent cancellation notification to leader {} for free tournament registration {}",
                            leader.getEmail(), registration.getId());
                }
            } else {
                // PAID TOURNAMENT: Mark for refund and notify payer
                registration.setRefundStatus(RefundStatus.PENDING);
                registrationRepository.save(registration);

                // Find the payer (person who created the SUCCESS transaction) and actual amount
                PayerInfo payerInfo = findPayerInfoFromTransactions(registration);

                if (payerInfo.payer != null) {
                    Map<String, Object> vars = new HashMap<>();
                    vars.put("tournamentName", tournamentName);
                    vars.put("teamName", teamName);
                    vars.put("amount", payerInfo.paidAmount); // Use actual paid amount

                    Map<String, Object> data = new HashMap<>();
                    data.put("registrationId", registration.getId());
                    data.put("tournamentId", tournamentId);

                    notificationService.send(
                            payerInfo.payer.getId(),
                            "TOURNAMENT_CANCELLED_REFUND",
                            vars,
                            data,
                            "/user-profile?tab=personal", // Redirect to profile to update bank info
                            true // Force email
                    );

                    log.info("Sent refund notification to payer {} for registration {}",
                            payerInfo.payer.getEmail(), registration.getId());
                }

                log.info("Marked registration {} for refund", registration.getId());
            }

        } catch (Exception e) {
            log.error("Failed to process refund marking for registration {}: {}",
                    registration.getId(), e.getMessage());
        }
    }

    /**
     * Phương thức này có transaction riêng cho việc xử lý một request refund đơn
     * lẻ.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void processSingleRefundForRequest(Events.RefundRequestedEvent event) {
        try {
            refundService.processRefund(
                    event.getRegistrationId(),
                    event.getAmountToRefund(),
                    event.getReason());
        } catch (Exception e) {
            log.error("Failed to process refund for registration {}: {}",
                    event.getRegistrationId(), e.getMessage());
        }
    }

    /**
     * Helper class to hold payer info and paid amount
     */
    private static class PayerInfo {
        User payer;
        long paidAmount;

        PayerInfo(User payer, long paidAmount) {
            this.payer = payer;
            this.paidAmount = paidAmount;
        }
    }

    /**
     * Find the user who created the SUCCESS transaction and the actual paid amount
     */
    private PayerInfo findPayerInfoFromTransactions(TournamentRegistration registration) {
        if (registration.getTransactions() == null || registration.getTransactions().isEmpty()) {
            // Fallback to current team leader and registration fee
            User leader = findCurrentTeamLeader(registration);
            return new PayerInfo(
                    leader,
                    registration.getRegistrationFee() != null ? registration.getRegistrationFee() : 0);
        }

        // Find SUCCESS transaction (paid successfully)
        return registration.getTransactions().stream()
                .filter(t -> t.getStatus() == Transaction.TransactionStatus.SUCCESS)
                .findFirst()
                .map(t -> new PayerInfo(t.getCreatedBy(), t.getAmount()))
                .orElseGet(() -> {
                    User leader = findCurrentTeamLeader(registration);
                    return new PayerInfo(
                            leader,
                            registration.getRegistrationFee() != null ? registration.getRegistrationFee() : 0);
                });
    }

    /**
     * Find the leader from TournamentRoster of the registration
     */
    private User findCurrentTeamLeader(TournamentRegistration registration) {
        // Find leader from roster of this specific registration
        return rosterRepository.findByTournamentRegistrationId(registration.getId()).stream()
                .filter(r -> r.getRole() == TeamMemberRole.LEADER)
                .findFirst()
                .map(r -> r.getUser())
                .orElse(registration.getTeam().getCreatedBy()); // Final fallback to team creator
    }
}
