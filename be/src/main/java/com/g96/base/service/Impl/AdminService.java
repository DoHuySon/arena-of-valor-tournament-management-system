package com.g96.base.service.Impl;

import com.g96.base.dto.AdminDashboardDTO;
import com.g96.base.dto.TournamentMonthlyStatsDTO;
import com.g96.base.dto.TransactionMonthlyRevenueDTO;
import com.g96.base.enums.TournamentStatus;
import com.g96.base.model.Ban;
import com.g96.base.model.Transaction;
import com.g96.base.model.User;
import com.g96.base.repository.*;
import com.g96.base.service.IAdminService;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AdminService implements IAdminService {
    private final TournamentRepository tournamentRepository;
    private final SeasonRepository seasonRepository;
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final BanRepository banRepository;

    public AdminService(TournamentRepository tournamentRepository,
                        SeasonRepository seasonRepository,
                        UserRepository userRepository,
                        TransactionRepository transactionRepository,
                        BanRepository banRepository)
        {
        this.tournamentRepository = tournamentRepository;
        this.seasonRepository = seasonRepository;
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.banRepository = banRepository;
        }
    public AdminDashboardDTO getDashboardData() {
        try {
            long totalTournaments = tournamentRepository.count();

            long totalSeasons = seasonRepository.count();

            long ongoingTournaments = tournamentRepository.countByStatus(TournamentStatus.ONGOING);

            long upcomingPublishTournaments = tournamentRepository.countByStatus(TournamentStatus.PLANNING);

            long openRegistrationTournaments = tournamentRepository.countByStatus(TournamentStatus.REGISTRATION_OPEN);

            long totalPlayers = userRepository.countByRoleName("PLAYER");

            Long totalFees = transactionRepository.sumAmountByTypeAndStatus(Transaction.TransactionType.PAYMENT, Transaction.TransactionStatus.SUCCESS);
            long totalRegistrationFees = (totalFees != null) ? totalFees : 0L;

            long bannedPlayers = banRepository.countDistinctUsersByStatus(Ban.BanStatus.ACTIVE);

            LocalDateTime twelveMonthsAgo = LocalDateTime.now().minusMonths(12);
            List<TournamentMonthlyStatsDTO> monthlyStats =
                    tournamentRepository.getMonthlyTournamentStats(twelveMonthsAgo);

            List<TransactionMonthlyRevenueDTO> monthlyRevenue =
                    transactionRepository.getMonthlyRevenue(
                            Transaction.TransactionType.PAYMENT,
                            Transaction.TransactionStatus.SUCCESS,
                            twelveMonthsAgo
                    );

            AdminDashboardDTO dashboard = AdminDashboardDTO.builder()
                    .totalTournaments(totalTournaments)
                    .totalSeasons(totalSeasons)
                    .ongoingTournaments(ongoingTournaments)
                    .upcomingPublishTournaments(upcomingPublishTournaments)
                    .openRegistrationTournaments(openRegistrationTournaments)
                    .totalPlayers(totalPlayers)
                    .totalRegistrationFees(totalRegistrationFees)
                    .bannedPlayers(bannedPlayers)
                    .monthlyTournamentStats(monthlyStats)
                    .monthlyRevenueStats(monthlyRevenue)
                    .build();
            return dashboard;
        } catch (Exception e) {
            throw new RuntimeException("Failed to fetch dashboard data", e);
        }
    }

}
