package com.g96.base.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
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
@Table(name = "bans")
public class Ban {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user; // Người chơi bị cấm

    @ManyToOne
    @JoinColumn(name = "referee_id", nullable = false)
    private User referee; // Trọng tài báo cáo

    @ManyToOne
    @JoinColumn(name = "report_id")
    private Report report; // Report gốc (nếu có)

    @ManyToOne
    @JoinColumn(name = "tournament_id")
    private Tournament tournament; // Tournament xảy ra vi phạm

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BanScope scope; // Phạm vi cấm: chỉ trong các tournament của Tournament Leader

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BanStatus status;

    private LocalDateTime expireDate; // Null = vĩnh viễn

    @Column(length = 50)
    private String banDurationText; // "1 tháng", "3 tháng", "Vĩnh viễn"

    @Column(nullable = false)
    private LocalDateTime createdDate;

    @ManyToOne
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy; // Tournament Leader đã cấm

    @Column(name = "revoke_reason", length = 2000)
    private String reason; // Lý do bị cấm (tái sử dụng column revoke_reason)

    @Column(name = "revoked_date", length = 5000)
    private String evidenceUrls; // JSON array of evidence image URLs (tái sử dụng column revoked_date)

    // Helper methods for evidenceUrls
    public void setEvidenceUrls(java.util.List<String> urls) {
        if (urls != null && !urls.isEmpty()) {
            try {
                this.evidenceUrls = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(urls);
            } catch (Exception e) {
                this.evidenceUrls = null;
            }
        } else {
            this.evidenceUrls = null;
        }
    }

    public java.util.List<String> getEvidenceUrlsList() {
        if (this.evidenceUrls != null && !this.evidenceUrls.isEmpty()) {
            try {
                return new com.fasterxml.jackson.databind.ObjectMapper().readValue(
                    this.evidenceUrls, 
                    new com.fasterxml.jackson.core.type.TypeReference<java.util.List<String>>() {}
                );
            } catch (Exception e) {
                return java.util.List.of();
            }
        }
        return java.util.List.of();
    }

    public enum BanScope {
        TOURNAMENT_LEADER  // Cấm trong các tournament của Tournament Leader
    }

    public enum BanStatus {
        ACTIVE,   // Đang bị cấm
        EXPIRED,  // Hết hạn
        REVOKED   // Đã hủy
    }
}
