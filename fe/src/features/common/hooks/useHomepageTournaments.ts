import { useState, useEffect, useCallback } from 'react';
import tournamentService from '../services/tournamentService';

interface TournamentPrize {
    id?: number;
    tournamentId: number;
    rank: number;
    prizeName: string;
    amount: number;
    description?: string;
}

export interface Tournament {
    id: number;
    title: string;
    registrationOpenDate: string;
    endDate: string;
    bannerUrl: string;
    description: string;
    organizationUnit: string;
    numberOfTeam: number;
    registeredTeamsCount?: number;
    competitionLocation: string;
    registrationFee?: number;
    status?: 'UPCOMING' | 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSE' | 'ONGOING' | 'FINISHED';
    prizes?: TournamentPrize[];
}

interface UseHomepageTournamentsReturn {
    ongoingTournaments: Tournament[];
    upcomingTournaments: Tournament[];
    finishedTournaments: Tournament[];
    banners: string[];
    isLoading: boolean;
    error: string;
    refetch: () => void;
}

/**
 * Custom hook to fetch and manage homepage tournaments data
 * Fetches ongoing tournaments, finished tournaments, and banner images
 */
export const useHomepageTournaments = (): UseHomepageTournamentsReturn => {
    const [ongoingTournaments, setOngoingTournaments] = useState<Tournament[]>([]);
    const [upcomingTournaments, setUpcomingTournaments] = useState<Tournament[]>([]);
    const [finishedTournaments, setFinishedTournaments] = useState<Tournament[]>([]);
    const [banners, setBanners] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const fetchTournaments = useCallback(async () => {
        setIsLoading(true);
        setError("");

        try {
            const [ongoingResponse, upcomingResponse, finishedResponse, bannersResponse] = await Promise.all([
                tournamentService.getRecentTournaments(),
                tournamentService.getUpcomingTournaments(),
                tournamentService.getFinishedTournaments(),
                tournamentService.getBanners(),
            ]);

            if (ongoingResponse.data?.code === 200) {
                setOngoingTournaments(ongoingResponse.data.data);
            }
            if (upcomingResponse.data?.code === 200) {
                setUpcomingTournaments(upcomingResponse.data.data);
            }
            if (finishedResponse.data?.code === 200) {
                setFinishedTournaments(finishedResponse.data.data);
            }
            if (bannersResponse.data?.code === 200) {
                setBanners(bannersResponse.data.data);
            }
        } catch (err: any) {
            setError(err.response?.data?.message || "Có lỗi xảy ra khi tải dữ liệu");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTournaments();
    }, [fetchTournaments]);

    return {
        ongoingTournaments,
        upcomingTournaments,
        finishedTournaments,
        banners,
        isLoading,
        error,
        refetch: fetchTournaments
    };
};
