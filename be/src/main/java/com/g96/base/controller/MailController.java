package com.g96.base.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.PaymentReminderRequest;
import com.g96.base.service.IMailService;

@RestController
@RequestMapping("/api/mail")
public class MailController {
    private final IMailService mailService;

    public MailController(IMailService mailService) {
        this.mailService = mailService;
    }

    @PreAuthorize("hasAuthority('ADMIN')")
    @PostMapping("/test")
    public ResponseEntity<?> sendTestEmail(@RequestBody String entity) {
        mailService.sendSimpleEmail(new String[] { "aov.tournament.system@gmail.com" }, "Test Email", entity);
        return ResponseEntity.ok("Email sent successfully");
    }

    @PreAuthorize("hasAnyAuthority('ADMIN', 'TOURNAMENT_LEADER')")
    @PostMapping("/payment-reminder")
    public ResponseEntity<?> sendPaymentReminder(@RequestBody PaymentReminderRequest request) {
        try {
            mailService.sendPaymentReminder(request.getTournamentRegistrationId(), request.getTournamentId());
            return ResponseEntity.ok("Email nhắc nhở thanh toán đã được gửi thành công");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Không thể gửi email: " + e.getMessage());
        }
    }

}
