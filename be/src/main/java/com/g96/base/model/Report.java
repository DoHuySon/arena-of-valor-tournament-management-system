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
@Table(name = "reports")
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = true) // Nullable for team reports
    private User user; // Người chơi bị báo cáo (null nếu là team report)

    @ManyToOne
    @JoinColumn(name = "referee_id", nullable = false)
    private User referee; // Trọng tài báo cáo

    @ManyToOne
    @JoinColumn(name = "tournament_registration_id")
    private TournamentRegistration tournamentRegistration; // Đội của người chơi

    @ManyToOne
    @JoinColumn(name = "match_id")
    private Match match; // Trận đấu xảy ra vi phạm

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReportType type;

    @Column(nullable = false, length = 2000)
    private String reason; // Lý do báo cáo

    @Column(length = 500)
    private String evidenceUrl; // URL ảnh bằng chứng

    @Column(nullable = false)
    private LocalDateTime createdDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReportStatus status;

    // Tournament Leader review
    @Column(name = "tournament_leader_reviewed")
    private Boolean tournamentLeaderReviewed = false;

    private LocalDateTime tournamentLeaderReviewedDate;

    @ManyToOne
    @JoinColumn(name = "tournament_leader_reviewed_by")
    private User tournamentLeaderReviewedBy;

    @Column(length = 1000)
    private String tournamentLeaderComment;

    // Link to Ban if approved
    @ManyToOne
    @JoinColumn(name = "ban_id")
    private Ban ban;

    // Team report tracking
    @Column(name = "is_team_report")
    private Boolean isTeamReport = false;

    @Column(name = "team_report_count")
    private Integer teamReportCount;

    @Column(name = "team_report_group_id", length = 100)
    private String teamReportGroupId;

    @Column(name = "is_read")
    private Boolean isRead = false;

    public enum ReportType {
        CHECK_IN,       // Vi phạm khi check-in
        IN_MATCH        // Vi phạm trong trận đấu
    }

    public enum ReportStatus {
        PENDING,                    // Chờ Tournament Leader xem xét
        TOURNAMENT_LEADER_APPROVED, // TL đã duyệt và cấm
        TOURNAMENT_LEADER_REJECTED  // TL từ chối
    }
}
