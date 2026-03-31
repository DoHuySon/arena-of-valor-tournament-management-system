package com.g96.base.controller;

import org.springframework.data.domain.Page;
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

import com.g96.base.dto.TournamentPayoutDTO;
import com.g96.base.model.TournamentPayout.PayoutStatus;
import com.g96.base.service.Impl.TournamentPayoutService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@RestController
@RequestMapping("/api/admin/payouts")
@RequiredArgsConstructor
@Slf4j
public class TournamentPayoutController {

    private final TournamentPayoutService payoutService;

    /**
     * Lấy danh sách các giải đấu cần thanh toán (có filter và phân trang)
     */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Page<TournamentPayoutDTO>> getPayouts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) PayoutStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        // Đồng bộ các giải đấu đã kết thúc trước khi trả về danh sách
        payoutService.syncFinishedTournaments();

        Page<TournamentPayoutDTO> payouts = payoutService.getPayouts(search, status, page, size);
        return ResponseEntity.ok(payouts);
    }

    /**
     * Xác nhận đã chuyển tiền cho giải đấu
     */
    @PostMapping(value = "/{payoutId}/confirm", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> confirmPayout(
            @PathVariable Long payoutId,
            @RequestParam("proofImage") MultipartFile proofImage,
            @RequestParam(value = "note", required = false) String note) {
        try {
            TournamentPayoutDTO result = payoutService.confirmPayout(payoutId, proofImage, note);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Error confirming payout: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * Cập nhật ảnh chứng từ cho payout đã hoàn thành
     */
    @PostMapping(value = "/{payoutId}/update-proof", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateProofImage(
            @PathVariable Long payoutId,
            @RequestParam("proofImage") MultipartFile proofImage,
            @RequestParam(value = "note", required = false) String note) {
        try {
            TournamentPayoutDTO result = payoutService.updateProofImage(payoutId, proofImage, note);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Error updating proof image: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * Lấy chi tiết một payout
     */
    @GetMapping("/{payoutId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getPayoutById(@PathVariable Long payoutId) {
        try {
            TournamentPayoutDTO payout = payoutService.getPayoutById(payoutId);
            return ResponseEntity.ok(payout);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * Lấy thống kê số lượng payout
     */
    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getPayoutStats() {
        long pendingCount = payoutService.countByStatus(PayoutStatus.PENDING);
        long completedCount = payoutService.countByStatus(PayoutStatus.COMPLETED);
        long pendingAmount = payoutService.sumTotalAmountByStatus(PayoutStatus.PENDING);
        long completedAmount = payoutService.sumTotalAmountByStatus(PayoutStatus.COMPLETED);
        return ResponseEntity.ok(new PayoutStatsResponse(pendingCount, completedCount, pendingAmount, completedAmount));
    }

    public record PayoutStatsResponse(long pending, long completed, long pendingAmount, long completedAmount) {
    }
}
