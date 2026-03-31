package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.CompletableFuture;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.g96.base.dto.TournamentPayoutDTO;
import com.g96.base.enums.TournamentStatus;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentPayout;
import com.g96.base.model.TournamentPayout.PayoutStatus;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.Transaction;
import com.g96.base.repository.TournamentPayoutRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TransactionRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class TournamentPayoutService {

    private final TournamentPayoutRepository payoutRepository;
    private final TournamentRepository tournamentRepository;
    private final TournamentRegistrationRepository registrationRepository;
    private final TransactionRepository transactionRepository;
    private final CloudinaryService cloudinaryService;

    /**
     * Lấy danh sách payout với filter và phân trang
     */
    @Transactional(readOnly = true)
    public Page<TournamentPayoutDTO> getPayouts(String search, PayoutStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<TournamentPayout> payouts = payoutRepository.findWithFilters(search, status, pageable);
        return payouts.map(this::toDTO);
    }

    /**
     * Đồng bộ và tạo payout records cho các giải đấu đã kết thúc
     * Tính totalAmount và overpaidAmount 1 lần khi tạo
     */
    @Transactional
    public void syncFinishedTournaments() {
        List<Tournament> finishedTournaments = tournamentRepository.findByStatus(TournamentStatus.FINISHED);

        for (Tournament tournament : finishedTournaments) {
            // Bỏ qua giải miễn phí (registrationFee = 0 hoặc null)
            if (tournament.getRegistrationFee() == null || tournament.getRegistrationFee() <= 0) {
                continue;
            }

            if (!payoutRepository.existsByTournamentId(tournament.getId())) {
                // Tính totalAmount và overpaidAmount
                PayoutAmounts amounts = calculatePayoutAmounts(tournament);

                TournamentPayout payout = TournamentPayout.builder()
                        .tournament(tournament)
                        .totalAmount(amounts.totalAmount)
                        .overpaidAmount(amounts.overpaidAmount)
                        .status(PayoutStatus.PENDING)
                        .createdAt(LocalDateTime.now())
                        .updatedAt(LocalDateTime.now())
                        .build();

                payoutRepository.save(payout);
                log.info("Created payout for tournament {}: totalAmount={}, overpaidAmount={}",
                        tournament.getTitle(), amounts.totalAmount, amounts.overpaidAmount);
            }
        }
    }

    /**
     * Tính totalAmount và overpaidAmount cho tournament
     */
    private PayoutAmounts calculatePayoutAmounts(Tournament tournament) {
        Long registrationFee = tournament.getRegistrationFee() != null ? tournament.getRegistrationFee() : 0L;

        List<TournamentRegistration> registrations = registrationRepository.findByTournamentId(tournament.getId());
        int confirmedTeamCount = 0;
        long totalPaidFromTransactions = 0L;

        for (TournamentRegistration reg : registrations) {
            if (reg.getStatus() == TournamentRegistration.RegistrationStatus.CONFIRMED) {
                confirmedTeamCount++;

                List<Transaction> successTx = transactionRepository
                        .findByTournamentRegistrationIdAndStatus(reg.getId(), Transaction.TransactionStatus.SUCCESS);
                for (Transaction tx : successTx) {
                    totalPaidFromTransactions += tx.getAmount();
                }
            }
        }

        // Tiền cần chuyển cho BTC = số đội CONFIRMED × phí đăng ký
        long totalAmount = (long) confirmedTeamCount * registrationFee;

        // Tiền thừa = tổng transactions - tiền cần chuyển
        long overpaidAmount = Math.max(0, totalPaidFromTransactions - totalAmount);

        return new PayoutAmounts(totalAmount, overpaidAmount);
    }

    /**
     * Helper class để trả về 2 giá trị
     */
    private record PayoutAmounts(long totalAmount, long overpaidAmount) {
    }

    /**
     * Xác nhận đã chuyển tiền cho giải đấu
     */
    @Transactional
    public TournamentPayoutDTO confirmPayout(Long payoutId, MultipartFile proofImage, String note)
            throws Exception {
        TournamentPayout payout = payoutRepository.findById(payoutId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thông tin thanh toán"));

        if (payout.getStatus() == PayoutStatus.COMPLETED) {
            throw new RuntimeException("Giải đấu này đã được xác nhận thanh toán trước đó");
        }

        // Upload proof image
        if (proofImage != null && !proofImage.isEmpty()) {
            CompletableFuture<String> uploadFuture = cloudinaryService.uploadImage(proofImage);
            String proofImageUrl = uploadFuture.get(); // Wait for upload to complete
            payout.setProofImageUrl(proofImageUrl);
        } else {
            throw new RuntimeException("Vui lòng upload ảnh chứng từ chuyển tiền");
        }

        payout.setStatus(PayoutStatus.COMPLETED);
        payout.setNote(note);
        payout.setUpdatedAt(LocalDateTime.now());

        payoutRepository.save(payout);
        log.info("Payout confirmed for tournament: {}", payout.getTournament().getTitle());

        return toDTO(payout);
    }

    /**
     * Cập nhật ảnh chứng từ cho payout đã hoàn thành
     */
    @Transactional
    public TournamentPayoutDTO updateProofImage(Long payoutId, MultipartFile proofImage, String note)
            throws Exception {
        TournamentPayout payout = payoutRepository.findById(payoutId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thông tin thanh toán"));

        if (payout.getStatus() != PayoutStatus.COMPLETED) {
            throw new RuntimeException("Chỉ có thể cập nhật ảnh cho các payout đã hoàn thành");
        }

        // Upload new proof image
        if (proofImage != null && !proofImage.isEmpty()) {
            // Delete old image from Cloudinary if exists
            String oldImageUrl = payout.getProofImageUrl();
            if (oldImageUrl != null && !oldImageUrl.isEmpty()) {
                try {
                    cloudinaryService.deleteImage(oldImageUrl).join();
                    log.info("Deleted old proof image from Cloudinary: {}", oldImageUrl);
                } catch (Exception e) {
                    log.warn("Failed to delete old proof image from Cloudinary: {}", e.getMessage());
                }
            }

            // Upload new image
            CompletableFuture<String> uploadFuture = cloudinaryService.uploadImage(proofImage);
            String proofImageUrl = uploadFuture.get();
            payout.setProofImageUrl(proofImageUrl);
        } else {
            throw new RuntimeException("Vui lòng upload ảnh chứng từ mới");
        }

        if (note != null) {
            payout.setNote(note);
        }
        payout.setUpdatedAt(LocalDateTime.now());

        payoutRepository.save(payout);
        log.info("Proof image updated for payout: {}", payoutId);

        return toDTO(payout);
    }

    /**
     * Lấy thông tin chi tiết payout
     */
    @Transactional(readOnly = true)
    public TournamentPayoutDTO getPayoutById(Long payoutId) {
        TournamentPayout payout = payoutRepository.findById(payoutId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thông tin thanh toán"));
        return toDTO(payout);
    }

    /**
     * Lấy payout theo tournament ID
     */
    @Transactional(readOnly = true)
    public TournamentPayoutDTO getPayoutByTournamentId(Long tournamentId) {
        TournamentPayout payout = payoutRepository.findByTournamentId(tournamentId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thông tin thanh toán cho giải đấu này"));
        return toDTO(payout);
    }

    /**
     * Đếm số lượng payout theo status
     */
    @Transactional(readOnly = true)
    public long countByStatus(PayoutStatus status) {
        return payoutRepository.findByStatus(status).size();
    }

    /**
     * Tổng amount theo status
     */
    @Transactional(readOnly = true)
    public long sumTotalAmountByStatus(PayoutStatus status) {
        return payoutRepository.sumTotalAmountByStatus(status);
    }

    /**
     * Convert entity to DTO
     */
    private TournamentPayoutDTO toDTO(TournamentPayout payout) {
        Tournament tournament = payout.getTournament();

        // Đếm số đội CONFIRMED
        long confirmedTeamCount = registrationRepository.findByTournamentId(tournament.getId())
                .stream()
                .filter(reg -> reg.getStatus() == TournamentRegistration.RegistrationStatus.CONFIRMED)
                .count();

        return TournamentPayoutDTO.builder()
                .id(payout.getId())
                .tournamentId(tournament.getId())
                .tournamentName(tournament.getTitle())
                .seasonName(tournament.getSeason() != null ? tournament.getSeason().getName() : null)
                .organizerName(tournament.getOrganizationUnit())
                .totalAmount(payout.getTotalAmount())
                .overpaidAmount(payout.getOverpaidAmount() != null ? payout.getOverpaidAmount() : 0L)
                .teamCount((int) confirmedTeamCount)
                .registrationFee(tournament.getRegistrationFee())
                .status(payout.getStatus())
                .proofImageUrl(payout.getProofImageUrl())
                .note(payout.getNote())
                .tournamentEndDate(tournament.getEndDate() != null ? tournament.getEndDate().atStartOfDay() : null)
                .updatedAt(payout.getUpdatedAt())
                .build();
    }
}
