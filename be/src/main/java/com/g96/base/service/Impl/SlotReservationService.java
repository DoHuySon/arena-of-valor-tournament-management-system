package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.ValidationResult;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.SlotReservation;
import com.g96.base.model.SlotReservation.ReservationStatus;
import com.g96.base.model.Team;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.User;
import com.g96.base.repository.SlotReservationRepository;
import com.g96.base.repository.TeamRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.LockTimeoutException;
import lombok.extern.slf4j.Slf4j;

/**
 * Service để quản lý việc reserve slot tạm thời trong giải đấu
 * Giải quyết race condition khi nhiều team cùng thanh toán cho slot cuối cùng
 */
@Service
@Slf4j
public class SlotReservationService {

    private final SlotReservationRepository slotReservationRepository;
    private final TournamentRepository tournamentRepository;
    private final TeamRepository teamRepository;
    private final TournamentRegistrationRepository registrationRepository;
    private final EntityManager entityManager;

    public SlotReservationService(
            SlotReservationRepository slotReservationRepository,
            TournamentRepository tournamentRepository,
            TeamRepository teamRepository,
            TournamentRegistrationRepository registrationRepository,
            EntityManager entityManager) {
        this.slotReservationRepository = slotReservationRepository;
        this.tournamentRepository = tournamentRepository;
        this.teamRepository = teamRepository;
        this.registrationRepository = registrationRepository;
        this.entityManager = entityManager;
    }

    @Transactional
    public ValidationResult reserveSlot(Long tournamentId, Long teamId, Long userId,
            LocalDateTime expiresAt, Long orderCode) {
        ValidationResult result = new ValidationResult();

        try {
            log.info("=== Starting reserveSlot for tournament {} team {} ===", tournamentId, teamId);

            Tournament tournament = entityManager.find(Tournament.class, tournamentId,
                    LockModeType.PESSIMISTIC_WRITE,
                    Map.of("jakarta.persistence.lock.timeout", 0));

            if (tournament == null) {
                result.setValid(false);
                result.setMessage("Không tìm thấy giải đấu");
                return result;
            }

            LocalDateTime now = LocalDateTime.now();
            cleanupExpiredReservationsForTournament(tournamentId, now);

            entityManager.refresh(tournament);

            long activeReservations = slotReservationRepository.countActiveReservations(tournamentId, now);
            int availableSlots = tournament.getNumberOfTeam().intValue() - (int) registrationRepository
                    .countByTournamentAndStatus(tournament, TournamentRegistration.RegistrationStatus.CONFIRMED);
            int actualAvailableSlots = availableSlots - (int) activeReservations;

            if (actualAvailableSlots <= 0) {
                result.setValid(false);
                result.setMessage("Giải đấu đã có đủ đội tham gia! Vui lòng chọn giải đấu khác.");
                return result;
            }

            var existingReservation = slotReservationRepository.findActiveReservation(tournamentId, teamId);
            if (existingReservation.isPresent()) {
                SlotReservation oldRes = existingReservation.get();
                oldRes.setStatus(ReservationStatus.CANCELLED);
                slotReservationRepository.save(oldRes);
            }

            Team team = teamRepository.findById(teamId)
                    .orElseThrow(() -> new NotFoundException("Không tìm thấy đội"));
            User user = entityManager.find(User.class, userId);
            if (user == null) {
                result.setValid(false);
                result.setMessage("Người dùng không tồn tại");
                return result;
            }

            List<TournamentRegistration> listRegistration = registrationRepository
                    .findByTournamentIdAndTeamIdAndStatusIn(tournamentId, teamId,
                            List.of(TournamentRegistration.RegistrationStatus.PENDING));
            if (listRegistration.isEmpty()) {
                result.setValid(false);
                result.setMessage("Đội chưa đăng ký tham gia giải đấu.");
                return result;
            }
            TournamentRegistration registration = listRegistration.get(0);

            SlotReservation reservation = SlotReservation.builder()
                    .tournament(tournament)
                    .team(team)
                    .user(user)
                    .registration(registration)
                    .createdAt(now)
                    .expiresAt(expiresAt)
                    .status(ReservationStatus.RESERVED)
                    .orderCode(orderCode)
                    .build();

            slotReservationRepository.save(reservation);

            result.setValid(true);
            result.setMessage("Suất tham gia đã được giữ chỗ thành công. Vui lòng hoàn tất thanh toán trong " +
                    java.time.Duration.between(now, expiresAt).toMinutes() + " phút.");
            return result;

        } catch (LockTimeoutException e) {
            result.setValid(false);
            result.setMessage("Có nhiều người đang đăng ký cùng lúc. Vui lòng thử lại sau vài giây.");
            return result;
        } catch (Exception e) {
            result.setValid(false);
            result.setMessage("Có lỗi xảy ra khi giữ chỗ: " + e.getMessage());
            return result;
        }
    }

    @Transactional
    public void confirmReservation(Long orderCode) {
        var reservation = slotReservationRepository.findByOrderCode(orderCode);

        if (reservation.isPresent()) {
            SlotReservation res = reservation.get();
            res.setStatus(ReservationStatus.CONFIRMED);
            slotReservationRepository.save(res);
            log.info("Reservation confirmed for orderCode: {}", orderCode);
        } else {
            log.warn("Reservation not found for orderCode: {}", orderCode);
        }
    }

    @Transactional
    public void cancelReservation(Long orderCode) {
        var reservation = slotReservationRepository.findByOrderCode(orderCode);

        if (reservation.isPresent()) {
            SlotReservation res = reservation.get();

            if (res.getStatus() == ReservationStatus.RESERVED) {
                res.setStatus(ReservationStatus.CANCELLED);
                slotReservationRepository.save(res);
                slotReservationRepository.flush();
                log.info("Hủy giữ chỗ thành công - ID={}, OrderCode={}", res.getId(), orderCode);
            } else {
                log.warn("Giữ chỗ không hợp lệ (current: {}), skipping cancel", res.getStatus());
            }
        } else {
            log.warn("Giữ chỗ không tìm thấy cho orderCode: {}", orderCode);
        }
    }

    @Transactional
    public void cancelReservationByTournamentAndTeam(Long tournamentId, Long teamId) {
        var reservation = slotReservationRepository.findActiveReservation(tournamentId, teamId);

        if (reservation.isPresent()) {
            SlotReservation res = reservation.get();
            res.setStatus(ReservationStatus.CANCELLED);
            slotReservationRepository.save(res);
            slotReservationRepository.flush();
            log.info("Hủy giữ chỗ thành công cho team={} tournament={}", teamId, tournamentId);
        } else {
            log.warn("Không tìm thấy giữ chỗ active cho team={} tournament={}", teamId, tournamentId);
        }
    }

    @Transactional
    public int cleanupExpiredReservations() {
        log.info("=== Starting cleanup expired reservations ===");
        LocalDateTime now = LocalDateTime.now();
        int count = slotReservationRepository.expireOldReservations(now);
        log.info("Cleaned up {} expired reservations", count);
        return count;
    }

    @Transactional
    public void cleanupExpiredReservationsForTournament(Long tournamentId, LocalDateTime now) {
        List<SlotReservation> expired = slotReservationRepository.findExpiredReservations(now);

        for (SlotReservation res : expired) {
            if (res.getTournament().getId().equals(tournamentId) &&
                    res.getStatus() == ReservationStatus.RESERVED) {
                res.setStatus(ReservationStatus.EXPIRED);
                slotReservationRepository.save(res);
                log.info("Giữ chỗ hết hạn cho đội trong giải đấu");
            }
        }
    }

    public boolean hasActiveReservation(Long userId) {
        return slotReservationRepository.hasActiveReservation(userId, LocalDateTime.now());
    }

    public int getActualAvailableSlots(Long tournamentId) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy giải đấu"));

        LocalDateTime now = LocalDateTime.now();

        long confirmedCount = registrationRepository
                .countByTournamentAndStatus(
                        tournament,
                        TournamentRegistration.RegistrationStatus.CONFIRMED);

        long activeReservations = slotReservationRepository
                .countActiveReservations(tournamentId, now);

        return Math.max(
                0,
                tournament.getNumberOfTeam().intValue()
                        - (int) confirmedCount
                        - (int) activeReservations);
    }

}
