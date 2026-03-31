package com.g96.base.controller;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.g96.base.dto.AdminRefundDTO;
import com.g96.base.enums.TeamMemberRole;
import com.g96.base.model.Transaction;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegistration.RefundStatus;
import com.g96.base.model.User;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.service.Impl.CloudinaryService;

import com.g96.base.service.INotificationService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@RestController
@RequestMapping("/api/admin/refunds")
@RequiredArgsConstructor
@Slf4j
public class AdminRefundController {

    private final TournamentRegistrationRepository registrationRepository;
    private final TournamentRosterRepository rosterRepository;
    private final CloudinaryService cloudinaryService;
    private final INotificationService notificationService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<AdminRefundDTO>> getAllRefunds(
            @RequestParam(required = false) String status) {

        List<TournamentRegistration> registrations;

        if (status != null && !status.isEmpty()) {
            try {
                RefundStatus refundStatus = RefundStatus.valueOf(status.toUpperCase());
                registrations = registrationRepository.findRefundEligibleRegistrations(refundStatus);
            } catch (IllegalArgumentException e) {
                registrations = registrationRepository.findAllRefundEligibleRegistrations();
            }
        } else {
            registrations = registrationRepository.findAllRefundEligibleRegistrations();
        }

        List<AdminRefundDTO> refundDTOs = new ArrayList<>();

        for (TournamentRegistration reg : registrations) {
            PayerInfo payerInfo = findPayerInfoFromTransactions(reg);

            AdminRefundDTO dto = AdminRefundDTO.builder()
                    .id(reg.getId())
                    .tournamentId(reg.getTournament().getId())
                    .tournamentName(reg.getTournament().getTitle())
                    .teamName(reg.getTeamName() != null ? reg.getTeamName() : reg.getTeam().getName())
                    .payerId(payerInfo.payer != null ? payerInfo.payer.getId() : null)
                    .payerName(payerInfo.payer != null ? payerInfo.payer.getName() : "N/A")
                    .payerEmail(payerInfo.payer != null ? payerInfo.payer.getEmail() : "N/A")
                    .bankName(payerInfo.payer != null ? payerInfo.payer.getBankName() : null)
                    .bankAccountNumber(payerInfo.payer != null ? payerInfo.payer.getBankAccountNumber() : null)
                    .bankAccountOwnerName(payerInfo.payer != null ? payerInfo.payer.getBankAccountOwnerName() : null)
                    .amount(payerInfo.paidAmount) // Use actual paid amount from transaction
                    .status(reg.getRefundStatus())
                    .proofUrl(reg.getRefundProofUrl())
                    .refundDate(reg.getRefundDate())
                    .registrationDate(reg.getRegistrationDate())
                    .build();

            refundDTOs.add(dto);
        }

        return ResponseEntity.ok(refundDTOs);
    }

    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getRefundStats() {
        List<TournamentRegistration> allRefunds = registrationRepository.findAllRefundEligibleRegistrations();

        long pendingCount = 0;
        long refundedCount = 0;
        long pendingAmount = 0;
        long refundedAmount = 0;

        for (TournamentRegistration reg : allRefunds) {
            if (reg.getRefundStatus() == RefundStatus.REFUNDED) {
                refundedCount++;
                refundedAmount += reg.getRefundedAmount() != null ? reg.getRefundedAmount() : 0;
            } else {
                pendingCount++;
                PayerInfo payerInfo = findPayerInfoFromTransactions(reg);
                pendingAmount += payerInfo.paidAmount;
            }
        }

        return ResponseEntity.ok(java.util.Map.of(
                "pending", pendingCount,
                "completed", refundedCount,
                "pendingAmount", pendingAmount,
                "completedAmount", refundedAmount));
    }

    @PostMapping(value = "/{id}/confirm", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> confirmRefund(
            @PathVariable Long id,
            @RequestParam("proofImage") MultipartFile proofImage,
            @RequestParam(value = "note", required = false) String note) {

        TournamentRegistration registration = registrationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Registration not found"));

        if (registration.getRefundStatus() == RefundStatus.REFUNDED) {
            return ResponseEntity.badRequest().body("Đã hoàn tiền trước đó");
        }

        try {
            // Upload proof image
            String proofUrl = cloudinaryService.uploadImage(proofImage).join();

            // Get actual paid amount from transaction
            PayerInfo payerInfo = findPayerInfoFromTransactions(registration);

            // Update registration
            registration.setRefundStatus(RefundStatus.REFUNDED);
            registration.setRefundProofUrl(proofUrl);
            registration.setRefundedAmount(payerInfo.paidAmount); // Use actual paid amount
            registration.setRefundDate(LocalDateTime.now());

            if (note != null && !note.isEmpty()) {
                String existingNotes = registration.getAdminNotes();
                registration.setAdminNotes(
                        (existingNotes != null ? existingNotes + "\n" : "") +
                                "[REFUND] " + note);
            }

            registrationRepository.save(registration);

            log.info("Refund confirmed for registration ID: {}", id);

            return ResponseEntity.ok("Xác nhận hoàn tiền thành công");

        } catch (Exception e) {
            log.error("Error confirming refund for registration ID: {}", id, e);
            return ResponseEntity.internalServerError().body("Lỗi khi xử lý hoàn tiền: " + e.getMessage());
        }
    }

    /**
     * Gửi lại nhắc nhở cho người dùng cập nhật thông tin ngân hàng để hoàn tiền
     */
    @PostMapping("/{id}/resend-reminder")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> resendBankInfoReminder(@PathVariable Long id) {
        TournamentRegistration registration = registrationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Registration not found"));

        if (registration.getRefundStatus() == RefundStatus.REFUNDED) {
            return ResponseEntity.badRequest().body("Đã hoàn tiền cho đăng ký này rồi");
        }

        // Find the payer
        PayerInfo payerInfo = findPayerInfoFromTransactions(registration);

        if (payerInfo.payer == null) {
            return ResponseEntity.badRequest().body("Không tìm thấy người nhận hoàn tiền");
        }

        try {
            String tournamentName = registration.getTournament().getTitle();
            String teamName = registration.getTeamName() != null ? registration.getTeamName()
                    : registration.getTeam().getName();

            java.util.Map<String, Object> vars = new java.util.HashMap<>();
            vars.put("tournamentName", tournamentName);
            vars.put("teamName", teamName);
            vars.put("amount", payerInfo.paidAmount);

            java.util.Map<String, Object> data = new java.util.HashMap<>();
            data.put("registrationId", registration.getId());
            data.put("tournamentId", registration.getTournament().getId());

            notificationService.send(
                    payerInfo.payer.getId(),
                    "TOURNAMENT_CANCELLED_REFUND",
                    vars,
                    data,
                    "/user-profile?tab=personal",
                    true // Force email
            );

            log.info("Resent bank info reminder to payer {} for registration {}",
                    payerInfo.payer.getEmail(), registration.getId());

            return ResponseEntity.ok("Đã gửi nhắc nhở thành công đến " + payerInfo.payer.getEmail());

        } catch (Exception e) {
            log.error("Error resending reminder for registration ID: {}", id, e);
            return ResponseEntity.internalServerError().body("Lỗi khi gửi nhắc nhở: " + e.getMessage());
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
