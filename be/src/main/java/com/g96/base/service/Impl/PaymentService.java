package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.config.VNPayConfiguration;
import com.g96.base.dto.TeamEligibilityReviewDTO;
import com.g96.base.dto.ValidationResult;
import com.g96.base.enums.TeamMemberStatus;
import com.g96.base.enums.VNPayResponseCode;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Team;
import com.g96.base.model.TeamMember;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegistration.RegistrationStatus;
import com.g96.base.model.Transaction;
import com.g96.base.repository.SlotReservationRepository;
import com.g96.base.repository.TeamMemberRepository;
import com.g96.base.repository.TeamRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.repository.TransactionRepository;
import com.g96.base.service.IPaymentService;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockTimeoutException;
import jakarta.servlet.http.HttpServletRequest;
import vn.payos.PayOS;
import vn.payos.model.v2.paymentRequests.PaymentLink;
import vn.payos.model.v2.paymentRequests.PaymentLinkStatus;
import vn.payos.model.webhooks.WebhookData;

@Service
public class PaymentService implements IPaymentService {

    private final TournamentRegistrationRepository tournamentRegistrationRepository;
    private final TeamRepository teamRepository;
    private final TournamentRepository tournamentRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final EligibilityService eligibilityService;
    private final EntityManager entityManager;
    private final TournamentRosterService rosterService;
    private final TournamentRosterRepository tournamentRosterRepository;
    private final TransactionRepository transactionRepository;
    private final TournamentRegistrationService tournamentRegistrationService;
    private final VNPayService vnPayService;
    private final VNPayConfiguration vnPayConfiguration;
    private final TournamentRosterService tournamentRosterService;
    private final PayOSService payOSService;
    private final SlotReservationService slotReservationService;
    private final SlotReservationRepository slotReservationRepository;
    private final PayOS payOS;

    public static final DateTimeFormatter PAYOS_DATE_TIME_FORMATTER = DateTimeFormatter
            .ofPattern("yyyy-MM-dd HH:mm:ss");

    public PaymentService(
            TournamentRegistrationRepository tournamentRegistrationRepository,
            TeamRepository teamRepository,
            TournamentRepository tournamentRepository,
            TeamMemberRepository teamMemberRepository,
            EligibilityService eligibilityService,
            EntityManager entityManager,
            TournamentRosterService rosterService,
            TournamentRosterRepository tournamentRosterRepository,
            TransactionRepository transactionRepository,
            TournamentRegistrationService tournamentRegistrationService,
            VNPayService vnPayService, VNPayConfiguration vnPayConfiguration,
            TournamentRosterService tournamentRosterService,
            PayOSService payOSService,
            SlotReservationService slotReservationService,
            SlotReservationRepository slotReservationRepository,
            PayOS payOS) {
        this.tournamentRegistrationRepository = tournamentRegistrationRepository;
        this.teamRepository = teamRepository;
        this.tournamentRepository = tournamentRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.eligibilityService = eligibilityService;
        this.entityManager = entityManager;
        this.rosterService = rosterService;
        this.tournamentRosterRepository = tournamentRosterRepository;
        this.transactionRepository = transactionRepository;
        this.tournamentRegistrationService = tournamentRegistrationService;
        this.vnPayService = vnPayService;
        this.vnPayConfiguration = vnPayConfiguration;
        this.tournamentRosterService = tournamentRosterService;
        this.payOSService = payOSService;
        this.slotReservationService = slotReservationService;
        this.slotReservationRepository = slotReservationRepository;
        this.payOS = payOS;
    }

    @Transactional
    public ValidationResult canCreatePayment(long tournamentId, long teamId) {
        ValidationResult result = new ValidationResult();
        LocalDateTime now = LocalDateTime.now();
        try {
            // Bước 1: Load Tournament và kiểm tra slot
            Tournament tournament = tournamentRepository.findById(tournamentId)
                    .orElseThrow(() -> new NotFoundException("Giải đấu không tồn tại với Id" + tournamentId));
            long activeReservations = slotReservationRepository.countActiveReservations(tournamentId, now);
            int availableSlots = tournament.getNumberOfTeam().intValue() - (int) tournamentRegistrationRepository
                    .countByTournamentAndStatus(tournament, TournamentRegistration.RegistrationStatus.CONFIRMED);
            int actualAvailableSlots = availableSlots - (int) activeReservations;
            if (actualAvailableSlots <= 0) {
                result.setValid(false);
                result.setMessage("Rất tiếc giải đấu đã đủ đội tham gia,mong lần sau bạn có thể đăng ký sớm hơn");
                return result;
            }

            List<RegistrationStatus> statuses = new ArrayList<>();
            statuses.add(RegistrationStatus.CONFIRMED);
            var confirmedReg = tournamentRegistrationRepository
                    .findByTournamentIdAndTeamIdAndStatusIn(tournamentId, teamId, statuses);
            if (confirmedReg.size() > 0) {
                result.setValid(false);
                result.setMessage("Đơn đăng ký này đã trả phí.");
                return result;
            }
            statuses.clear();
            statuses.add(RegistrationStatus.PENDING);
            var reg = tournamentRegistrationRepository
                    .findByTournamentIdAndTeamIdAndStatusIn(tournamentId, teamId, statuses);
            if (reg.isEmpty()) {
                result.setValid(false);
                result.setMessage("Không tìm thấy đơn đăng ký cho giải đấu và đội này.");
                return result;
            }

            if (reg.size() > 1) {
                result.setValid(false);
                result.setMessage("Tìm thấy nhiều đơn đăng ký cho giải đấu và đội này.");
                return result;
            }

            System.out.println(reg.get(0).getId());

            Team team = teamRepository.findById(teamId)
                    .orElseThrow(() -> new NotFoundException("Team not found with id: " + teamId));
            List<TeamMember> activeMembers = teamMemberRepository.findAllByTeamAndStatus(team, TeamMemberStatus.ACTIVE);
            if (activeMembers.isEmpty()) {
                result.setValid(false);
                result.setMessage("Team has no active members.");
                return result;
            }
            // Bước 5: Kiểm tra eligibility với dữ liệu locked
            TeamEligibilityReviewDTO eligibility = eligibilityService.checkTeamEligibilityForTournament(teamId,
                    tournamentId);
            if (!eligibility.isCanProceed()) {
                result.setValid(false);
                result.setMessage("Team không đủ điều kiện: " +
                        eligibility.getWarningMessage());
                return result;
            }
            result.setValid(true);
            result.setMessage("Validation successful");
            return result;
        } catch (LockTimeoutException e) {
            result.setValid(false);
            result.setMessage("Không thể lock tài nguyên, vui lòng thử lại sau 60 giây.");
            return result;
        }
    }

    @Transactional
    public void handlePayment(Map<String, String> vnp_Params, HttpServletRequest request) throws Exception {
        String vnp_ResponseCode = vnp_Params.get(vnPayConfiguration.getVN_PAY_RESPONSE_CODE());
        String vnp_TxnRef = vnp_Params.get(vnPayConfiguration.getVN_PAY_TXN_REF());
        String vnp_TransactionNo = vnp_Params.get(vnPayConfiguration.getVN_PAY_TRANSACTION_NO());
        var vnp_PayDate = vnp_Params.get(vnPayConfiguration.getVN_PAY_PAY_DATE());
        long amount = Long
                .parseLong(vnp_Params.get("vnp_Amount")) / 100; // VNPay gửi amount tính bằng đơn vị nhỏ nhất (ví dụ:
                                                                // 100 VND = 10000)
        long registrationId = Long
                .parseLong(vnp_TxnRef.split("_")[0]);

        TournamentRegistration registration = tournamentRegistrationRepository.findById(registrationId).get();

        if (registration == null) {
            return;
        }

        Transaction transaction = registration.getTransactions().stream()
                .filter(t -> t.getVnpTxnRef().equals(vnp_TxnRef))
                .findFirst()
                .orElse(null);
        if (transaction == null) {
            return;
        }
        transaction.setVnpResponseCode(VNPayResponseCode.fromCode(vnp_ResponseCode));
        transaction.setVnpTransactionNo(vnp_TransactionNo);

        if (VNPayResponseCode.SUCCESS.getCode().equals(vnp_ResponseCode)) {
            transaction.setStatus(Transaction.TransactionStatus.SUCCESS);

            transaction.setPayDate(LocalDateTime.parse(vnp_PayDate, DateTimeFormatter.ofPattern("yyyyMMddHHmmss")));
            if (registration.getStatus() != RegistrationStatus.CONFIRMED) {
                tournamentRosterService.finalizeRoster(
                        registration.getTournament().getId(),
                        registration.getTeam().getId());
                registration.setStatus(RegistrationStatus.CONFIRMED);
            } else {
                String refundTxnRef = vnPayService.processRefund(vnp_TxnRef, amount, vnp_TransactionNo, vnp_PayDate,
                        "Lệ phí đã được thanh toán", VNPayConfiguration.getIpAddress(request));
                Transaction refundTransaction = new Transaction();
                refundTransaction.setVnpTxnRef(refundTxnRef);
                refundTransaction.setTournamentRegistration(registration);
                refundTransaction.setAmount(amount);
                refundTransaction.setStatus(Transaction.TransactionStatus.PENDING);
                refundTransaction.setTransactionType(Transaction.TransactionType.REFUND);
                registration.getTransactions().add(refundTransaction);
            }
        } else if (VNPayResponseCode.CUSTOMER_CANCEL.equals(vnp_ResponseCode)) {
            transaction.setStatus(Transaction.TransactionStatus.CANCELLED);
        } else {
            transaction.setStatus(Transaction.TransactionStatus.FAILED);
        }

        tournamentRegistrationRepository.save(registration);
    }

    public void handleRefund(Map<String, String> vnp_Params, HttpServletRequest request) throws Exception {
        // Cập nhật trạng thái transaction refund => success
    }

    @Override
    public Transaction createTransaction(TournamentRegistration registration, long amount, LocalDateTime expireAt,
            com.g96.base.model.User createdBy) {

        try {
            long timestamp = System.currentTimeMillis();
            Transaction transaction = new Transaction();
            transaction.setTournamentRegistration(registration);
            transaction.setOrderCode((timestamp * 100L) + registration.getId());
            transaction.setAmount(amount);
            transaction.setExpiredAt(expireAt);
            transaction.setStatus(Transaction.TransactionStatus.PENDING);
            transaction.setTransactionType(Transaction.TransactionType.PAYMENT);
            transaction.setCreatedBy(createdBy);
            return transaction;
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Error creating transaction", e);
        }
    }

    @Transactional
    public String createPayment(long tournamentId, long teamId) {
        try {
            List<RegistrationStatus> statuses = new ArrayList<>();
            statuses.add(RegistrationStatus.PENDING);
            var reg = tournamentRegistrationRepository
                    .findByTournamentIdAndTeamIdAndStatusIn(tournamentId, teamId, statuses);
            if (reg.isEmpty()) {
                throw new NotFoundException("Không tìm thấy đơn đăng ký giải đấu của đội này.");
            }
            TournamentRegistration registration = reg.get(0);

            TeamMember leader = teamMemberRepository
                    .findByTeamIdAndRole(teamId, com.g96.base.enums.TeamMemberRole.LEADER)
                    .orElseThrow(() -> new NotFoundException("Không tìm thấy đội trưởng của đội: " + teamId));
            Long leaderId = leader.getUser().getId();

            LocalDateTime now = LocalDateTime.now();
            LocalDateTime expiredAt = now.plusMinutes(vnPayConfiguration.getPAYMENT_EXPIRY_MINUTES());

            Transaction transaction = createTransaction(registration, registration.getRegistrationFee(), expiredAt,
                    leader.getUser());

            ValidationResult reservationResult = slotReservationService.reserveSlot(
                    tournamentId,
                    teamId,
                    leaderId,
                    expiredAt,
                    transaction.getOrderCode());

            if (!reservationResult.isValid()) {
                throw new IllegalStateException(reservationResult.getMessage());
            }

            ZonedDateTime zdt = ZonedDateTime.of(expiredAt, ZoneId.systemDefault());
            long expirySeconds = zdt.toEpochSecond();

            String paymentUrl = payOSService.createPaymentUrl(
                    registration.getRegistrationFee(),
                    transaction.getOrderCode(),
                    "Thanh toán lệ phí",
                    expirySeconds);
            registration.getTransactions().add(transaction);
            tournamentRegistrationRepository.save(registration);
            return paymentUrl;
        } catch (IllegalStateException | NotFoundException e) {
            e.printStackTrace();
            throw e;
        } catch (Exception e) {
            // Các lỗi khác wrap thành RuntimeException
            e.printStackTrace();
            throw new RuntimeException("Lỗi không mong muốn khi tạo thanh toán: " + e.getMessage(), e);
        }
    }

    @Transactional
    public void handlePayOSWebhook(WebhookData data) {
        long orderCode = data.getOrderCode();

        Transaction transaction = transactionRepository.findByOrderCode(orderCode);
        if (transaction == null) {
            return;
        }
        // Double-check với PayOS API để đảm bảo giao dịch hợp lệ
        // Ngăn chặn trường hợp giả mạo webhook dù có chữ ký đúng
        if ("00".equals(data.getCode())) {
            try {
                PaymentLink paymentInfo = payOS.paymentRequests().get(orderCode);

                // Kiểm tra trạng thái thanh toán từ PayOS
                if (paymentInfo.getStatus() != PaymentLinkStatus.PAID) {
                    return;
                }
                if (paymentInfo.getAmount() != transaction.getAmount()) {
                    transaction.setDescription("Số tiền không khớp giữa PayOS và hệ thống, PayOS: "
                            + paymentInfo.getAmount() + ", Hệ thống: " + transaction.getAmount());
                    transactionRepository.save(transaction);
                    return;
                }
            } catch (Exception e) {
                System.out.println("Lỗi khi verify với PayOS API: " + e.getMessage());
                e.printStackTrace();
                // Không xử lý webhook nếu không verify được
                return;
            }
        }
        TournamentRegistration registration = transaction.getTournamentRegistration();

        if ("00".equals(data.getCode())) {
            transaction.setStatus(Transaction.TransactionStatus.SUCCESS);
            transaction.setPayDate(LocalDateTime.parse(data.getTransactionDateTime(), PAYOS_DATE_TIME_FORMATTER));

            if (registration.getStatus() == RegistrationStatus.PENDING) {
                tournamentRosterService.finalizeRoster(
                        registration.getTournament().getId(),
                        registration.getTeam().getId());
                registration.setStatus(RegistrationStatus.CONFIRMED);

                slotReservationService.confirmReservation(orderCode);
            }
        } else if ("24".equals(data.getCode())) {
            transaction.setStatus(Transaction.TransactionStatus.CANCELLED);

            slotReservationService.cancelReservation(orderCode);
            System.out.println("Hủy thanh toán, suất đội tham gia được giải phóng cho orderCode: " + orderCode);
        } else {
            transaction.setStatus(Transaction.TransactionStatus.FAILED);
            transaction.setDescription(data.getDescription());
            slotReservationService.cancelReservation(orderCode);
            System.out.println("Thanh toán thất bại, suất đội tham gia được giải phóng cho orderCode: " + orderCode);
        }

        tournamentRegistrationRepository.save(registration);
    }

    public void cancelTransaction(Long tournamentId, Long teamId) {
        List<TournamentRegistration> registrations = tournamentRegistrationRepository
                .findByTournamentIdAndTeamIdAndStatusIn(tournamentId, teamId,
                        List.of(RegistrationStatus.PENDING));

        if (registrations.isEmpty()) {
            throw new RuntimeException("Registration not found");
        }

        TournamentRegistration registration = registrations.get(0);

        // Lấy TẤT CẢ transactions PENDING (có thể có nhiều nếu user tạo payment link
        // nhiều lần)
        List<Transaction> pendingTransactions = transactionRepository.findAllByTournamentRegistrationIdAndStatus(
                registration.getId(),
                Transaction.TransactionStatus.PENDING);

        // Cancel tất cả transactions PENDING
        for (Transaction transaction : pendingTransactions) {
            Long orderCode = transaction.getOrderCode();

            // GỌI PAYOS API ĐỂ HỦY PAYMENT LINK
            boolean payosCancelled = payOSService.cancelPaymentLink(
                    orderCode,
                    "Người dùng hủy thanh toán");

            if (payosCancelled) {
                System.out.println("Đã hủy payment link trên PayOS cho orderCode: " + orderCode);
            } else {
                System.out.println(
                        "Không thể hủy payment link trên PayOS (có thể đã hết hạn hoặc đã thanh toán) orderCode: "
                                + orderCode);
            }

            // Vẫn đánh dấu CANCELLED trong database dù PayOS API thất bại
            transaction.setStatus(Transaction.TransactionStatus.CANCELLED);
            transactionRepository.save(transaction);
            System.out.println("Cancelled transaction orderCode: " + transaction.getOrderCode());
        }

        slotReservationService.cancelReservationByTournamentAndTeam(tournamentId, teamId);

        System.out.println("Cancelled " + pendingTransactions.size()
                + " pending transaction(s) and released slot for team=" + teamId + " tournament=" + tournamentId);
    }

}
