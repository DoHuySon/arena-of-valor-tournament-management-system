import React from 'react';
import { Spinner } from '../../../../components/ui/loading/Spinner';
import CardTournament from '../Card/CardTournament';
import type { Tournament } from '../../hooks/useHomepageTournaments';

interface TournamentSectionProps {
    title: string;
    tournaments: Tournament[];
    isLoading: boolean;
    error: string;
    emptyMessage: string;
    onView: (id: number) => void;
    onRegister?: (id: number) => void;
}

/**
 * Tournament section component that displays a grid of tournaments
 * Handles loading, error, and empty states
 */
export const TournamentSection: React.FC<TournamentSectionProps> = ({
    title,
    tournaments,
    isLoading,
    error,
    emptyMessage,
    onView,
    onRegister
}) => {
    return (
        <div className="w-full mx-auto mb-8 sm:mb-10 space-y-3">

            {title && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xl sm:text-2xl font-bold text-brand-text-main">{title}</h3>
                </div>
            )}

            {isLoading ? (
                <div className="flex justify-center items-center h-48">
                    <Spinner size="lg" />
                </div>
            ) : error ? (
                <div className="text-red-400 text-center">{error}</div>
            ) : tournaments.length === 0 ? (
                <div className="text-brand-text-muted text-center py-8 rounded-theme bg-brand-surface-soft/50 border-theme border-brand-border-subtle/40">{emptyMessage}</div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
                    {tournaments.map((tournament) => {
                        // Calculate time remaining for registration
                        const endDate = new Date(tournament.endDate);
                        const now = new Date();
                        const timeRemaining = endDate.getTime() - now.getTime();

                        const daysRemaining = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
                        const hoursRemaining = Math.floor(
                            (timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
                        );

                        let timeLeftText;
                        if (timeRemaining <= 0) {
                            timeLeftText = "Đã hết hạn đăng ký";
                        } else if (daysRemaining > 0) {
                            timeLeftText = `Còn ${daysRemaining} ngày`;
                            if (hoursRemaining > 0) {
                                timeLeftText += ` ${hoursRemaining} giờ`;
                            }
                        } else if (hoursRemaining > 0) {
                            timeLeftText = `Còn ${hoursRemaining} giờ`;
                        } else {
                            timeLeftText = "Dưới 1 giờ";
                        }

                        // Calculate total prize
                        const totalPrize = tournament.prizes?.reduce(
                            (sum, prize) => sum + (prize.amount || 0),
                            0
                        ) || 0;

                        return (
                            <CardTournament
                                key={tournament.id}
                                id={tournament.id}
                                image={tournament.bannerUrl}
                                name={tournament.title}
                                current={tournament.registeredTeamsCount || 0}
                                max={tournament.numberOfTeam}
                                organizationUnit={tournament.organizationUnit}
                                timeLeft={timeLeftText}
                                dateRange={`${new Date(tournament.registrationOpenDate).toLocaleDateString(
                                    "vi-VN"
                                )} - ${new Date(tournament.endDate).toLocaleDateString("vi-VN")}`}
                                totalPrize={totalPrize}
                                registrationFee={tournament.registrationFee}
                                status={tournament.status}
                                onView={onView}
                                onRegister={onRegister}
                            />
                        );
                    })}
                </div>
            )}
        </div>
    );
};
