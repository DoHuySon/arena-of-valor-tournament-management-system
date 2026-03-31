package com.g96.base.dto;

import lombok.*;

import java.util.List;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminDashboardDTO {
    // Tổng số giải đấu trong toàn hệ thống
    private long totalTournaments;

    // Tổng số mùa giải (nếu bạn có khái niệm Season riêng biệt)
    private long totalSeasons;

    // Số giải đấu đang diễn ra (ongoing)
    private long ongoingTournaments;

    // Số giải đấu sắp công bố (scheduled / upcoming publish)
    private long upcomingPublishTournaments;

    // Số giải đấu đang mở đăng ký
    private long openRegistrationTournaments;

    // Tổng số người chơi (users có vai trò player)
    private long totalPlayers;

    // Tổng tiền lệ phí đã thanh toán (tổng registration fee đã thu được)
    private long totalRegistrationFees;

    // Số người chơi đang bị ban
    private long bannedPlayers;

    private List<TournamentMonthlyStatsDTO> monthlyTournamentStats;
    private List<TransactionMonthlyRevenueDTO> monthlyRevenueStats;
}
