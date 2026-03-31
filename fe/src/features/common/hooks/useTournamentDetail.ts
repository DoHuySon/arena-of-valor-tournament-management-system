import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../../api/axios';
import { toast } from 'react-toastify';

export interface TournamentPrize {
    id?: number;
    tournamentId?: number;
    rank: number;
    prizeName: string;
    amount: number;
    description?: string;
}

export interface TournamentRegulation {
    id?: number;
    tournamentId?: number;
    ruleTitle: string;
    ruleContent: string;
}

export interface TournamentRule {
    id?: number;
    tournamentId?: number;
    ruleKey: string;
    ruleType: string;
    value: string;
    description?: string;
    isRequired: boolean;
    createdAt?: string;
}

export interface TournamentTimeline {
    id?: number;
    tournamentId?: number;
    title: string;
    startDate: string;
    endDate: string;
}

export interface Tournament {
    id: number;
    title: string;
    description: string;
    bannerUrl: string;
    startDate: string;
    endDate: string;
    registrationOpenDate?: string;
    registrationCloseDate?: string;
    organizationUnit: string;
    numberOfTeam: number;
    registeredTeamsCount?: number;
    competitionLocation: string;
    registrationFee?: number;
    status: 'UPCOMING' | 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSE' | 'ONGOING' | 'FINISHED';
    prizes?: TournamentPrize[];
    regulations?: TournamentRegulation[];
    tournamentRules?: TournamentRule[];
    timelines?: TournamentTimeline[];
    gameMode?: string;
    // Computed fields for UI
    name?: string;
    bannerImage?: string;
    location?: string;
    maxTeams?: number;
    totalPrize?: number;
    prizeDistribution?: {
        position: string;
        amount: number;
        percentage: number;
    }[];
    timeline?: {
        phase: string;
        date: string;
        description: string;
        completed: boolean;
    }[];
}

interface UseTournamentDetailReturn {
    tournament: Tournament | null;
    loading: boolean;
    refetch: () => Promise<void>;
}

/**
 * Custom hook to fetch and process tournament detail data
 * Handles status calculation, prize distribution, and timeline mapping
 */
export const useTournamentDetail = (tournamentId: string | undefined): UseTournamentDetailReturn => {
    const [tournament, setTournament] = useState<Tournament | null>(null);
    const [loading, setLoading] = useState(true);

    const formatDate = useCallback((dateString: string) => {
        return new Date(dateString).toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }, []);

    const fetchTournament = useCallback(async () => {
        if (!tournamentId) {
            setLoading(false);
            return;
        }

        try {
            const response = await axiosInstance.get(`/api/tournaments/${tournamentId}`);
            const tournamentData = response.data.data;

            // Use status directly from database (no date-based calculation)
            const tournamentStatus: Tournament['status'] = tournamentData.status || 'UPCOMING';

            // Calculate total prize
            const totalPrize = tournamentData.prizes?.reduce(
                (sum: number, prize: TournamentPrize) => sum + (prize.amount || 0),
                0
            ) || 0;

            // Map prize distribution with percentages
            const prizeDistribution = tournamentData.prizes
                ?.map((prize: TournamentPrize) => ({
                    position: prize.prizeName,
                    amount: prize.amount || 0,
                    percentage: Math.round(((prize.amount || 0) / totalPrize) * 100)
                }))
                .sort((a: { amount: number }, b: { amount: number }) => b.amount - a.amount) || [];

            // Map timeline
            const timeline = (tournamentData.timelines || [])
                .map((t: TournamentTimeline) => ({
                    phase: t.title,
                    date: t.startDate,
                    description: `${formatDate(t.startDate)} - ${formatDate(t.endDate)}`,
                    completed: new Date() > new Date(t.endDate)
                }))
                .sort((a: { date: string }, b: { date: string}) => 
                    new Date(a.date).getTime() - new Date(b.date).getTime()
                );

            const mappedTournament: Tournament = {
                ...tournamentData,
                status: tournamentStatus,
                name: tournamentData.title,
                bannerImage: tournamentData.bannerUrl,
                location: tournamentData.competitionLocation,
                maxTeams: tournamentData.numberOfTeam,
                registeredTeamsCount: tournamentData.registeredTeamsCount || 0,
                totalPrize,
                prizeDistribution,
                timeline,
                gameMode: "Liên Quân Mobile",
                regulations: tournamentData.regulations || [],
                tournamentRules: tournamentData.tournamentRules || []
            };

            setTournament(mappedTournament);
        } catch (error) {
            console.error('Error fetching tournament:', error);
            toast.error('Không thể tải thông tin giải đấu');
        } finally {
            setLoading(false);
        }
    }, [tournamentId, formatDate]);

    useEffect(() => {
        fetchTournament();
    }, [fetchTournament]);

    return {
        tournament,
        loading,
        refetch: fetchTournament
    };
};
