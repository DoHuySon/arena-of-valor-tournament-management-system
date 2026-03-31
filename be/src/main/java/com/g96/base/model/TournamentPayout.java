package com.g96.base.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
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
@Table(name = "tournament_payouts")
public class TournamentPayout {

    public enum PayoutStatus {
        PENDING("Chờ thanh toán"),
        COMPLETED("Đã thanh toán");

        private final String displayName;

        PayoutStatus(String displayName) {
            this.displayName = displayName;
        }

        public String getDisplayName() {
            return displayName;
        }
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tournament_id", nullable = false, unique = true)
    private Tournament tournament;

    @Column(nullable = false)
    private Long totalAmount; // Tiền cần chuyển cho BTC (= số đội CONFIRMED × phí đăng ký)

    @Column
    @Builder.Default
    private Long overpaidAmount = 0L; // Tiền thừa do user chuyển nhiều lần

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PayoutStatus status;

    @Column(length = 1000)
    private String proofImageUrl;

    @Column(length = 500)
    private String note;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
