package com.g96.base.model;

import java.time.LocalDateTime;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "tournament_registrations")
public class TournamentRegistration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tournament_id", nullable = false)
    private Tournament tournament;

    private String teamName; // Tên đội tham gia

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "team_id", nullable = false)
    private Team team;

    @Column(nullable = false)
    private LocalDateTime registrationDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RegistrationStatus status;

    @Column(length = 1000)
    private String adminNotes; // Ghi chú từ admin (lý do từ chối, v.v.)

    private Long registrationFee; // Phí đăng ký

    @OneToMany(mappedBy = "tournamentRegistration", fetch = FetchType.LAZY)
    private List<TournamentRoster> roster; // Danh sách thành viên đã xác nhận

    @Column(name = "team_logo_url")
    private String teamLogoUrl;

    @OneToMany(mappedBy = "tournamentRegistration", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    private List<Transaction> transactions; // Lịch sử thanh toán

    // Refund tracking fields
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private RefundStatus refundStatus = RefundStatus.NONE;

    @Column(name = "refund_proof_url")
    private String refundProofUrl;

    @Column(name = "refunded_amount")
    private Long refundedAmount;

    @Column(name = "refund_date")
    private LocalDateTime refundDate;

    public enum RegistrationStatus {
        PENDING, // Chờ phê duyệt
        RECRUITING, // Đang tuyển thành viên
        REJECTED, // Bị từ chối
        CANCELLED, // Team tự hủy
        CONFIRMED // Đã xác nhận (thanh toán xong)
    }

    public enum RefundStatus {
        NONE, // Không cần hoàn tiền
        PENDING, // Đang chờ hoàn tiền
        REFUNDED // Đã hoàn tiền
    }
}
