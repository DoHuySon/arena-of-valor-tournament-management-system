import React, { createContext, useContext, useEffect, useState } from 'react';
import axiosInstance from '../api/axios';
import { toast } from 'react-toastify';

interface Season {
    id: number;
    name: string;
    startDate: string;
    endDate: string;
}

interface TournamentPrize {
    id?: number;
    tournamentId?: number;
    rank: number;
    prizeName: string;
    amount: number;
    description?: string;
}

interface TournamentRegulation {
    id?: number;
    tournamentId?: number;
    ruleTitle: string;
    ruleContent: string;
}

interface TournamentTimeline {
    id?: number;
    tournamentId?: number;
    title: string;
    startDate: string;
    endDate?: string;
}

interface Tournament {
    id: number;
    title: string;
    endDate: string;
    registrationOpenDate: string;
    status: 'PLANNING' | 'UPCOMING' | 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSE' | 'ONGOING' | 'FINISHED' | 'CANCELLED';
    organizationUnit?: string;
    bannerUrl?: string;
    description?: string;
    numberOfTeam?: number;
    registeredTeamsCount?: number;
    competitionLocation?: string;
    registrationFee?: number;
    seasonId: number;
    season: Season;
    prizes?: TournamentPrize[];
    regulations?: TournamentRegulation[];
    timelines?: TournamentTimeline[];
    createdByUserId?: number;
}

interface TournamentContextType {
    tournaments: Tournament[];
    seasons: Season[];
    isLoading: boolean;
    error: string | null;
    refetchTournaments: () => Promise<void>;
}

const TournamentContext = createContext<TournamentContextType | undefined>(undefined);

export const TournamentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [tournaments, setTournaments] = useState<Tournament[]>([]);
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            setIsLoading(true);
            setError(null);
            
            console.log('TournamentContext: Starting to fetch data');
            
            // Fetch tournaments (public endpoint - không cần token)
            console.log('TournamentContext: Sending request to /api/tournaments/all');
            const tournamentsRes = await axiosInstance.get('/api/tournaments/all');
            
            console.log('TournamentContext: Tournament response received', {
                status: tournamentsRes.status,
                hasData: tournamentsRes.data && tournamentsRes.data.data ? true : false
            });
            
            if (tournamentsRes.data && tournamentsRes.data.data) {
                const tournaments = Array.isArray(tournamentsRes.data.data) ? tournamentsRes.data.data : [];
                console.log(`TournamentContext: Loaded ${tournaments.length} tournaments`);
                setTournaments(tournaments);
                
                // Fetch seasons (public endpoint - không cần token)
                try {
                    console.log('TournamentContext: Fetching seasons data');
                    const seasonsRes = await axiosInstance.get('/api/seasons');
                    
                    console.log('TournamentContext: Seasons response received', {
                        status: seasonsRes.status,
                        hasData: seasonsRes.data && seasonsRes.data.data ? true : false
                    });
                    
                    if (seasonsRes.data && seasonsRes.data.data) {
                        const seasonsData = Array.isArray(seasonsRes.data.data) ? seasonsRes.data.data : [];
                        console.log(`TournamentContext: Loaded ${seasonsData.length} seasons`);
                        setSeasons(seasonsData);
                    }
                } catch (seasonError) {
                    console.error('TournamentContext: Error fetching seasons:', seasonError);
                    // Don't throw error for seasons - just set empty array
                    setSeasons([]);
                }
            } else {
                console.log('TournamentContext: Invalid tournament data format received');
                throw new Error('Invalid tournament data format');
            }
            
        } catch (error: any) {
            console.error('TournamentContext: Error fetching tournament data:', error);
            let errorMessage = 'Không thể tải dữ liệu giải đấu';

            if (error.response) {
                // Xử lý các mã lỗi HTTP cụ thể
                switch (error.response.status) {
                    case 404:
                        errorMessage = 'Không tìm thấy dữ liệu yêu cầu';
                        break;
                    case 500:
                        errorMessage = 'Lỗi hệ thống, vui lòng thử lại sau';
                        break;
                    default:
                        errorMessage = error.response.data?.message || 'Có lỗi xảy ra, vui lòng thử lại';
                }
            } else if (error.message) {
                console.log(`TournamentContext: Error message: ${error.message}`);
                errorMessage = error.message;
            }

            setError(errorMessage);
            toast.error(errorMessage);
            
            // Reset data on error
            setTournaments([]);
            setSeasons([]);
        } finally {
            setIsLoading(false);
            console.log('TournamentContext: Fetch data completed');
        }
    };

    // Track mounted state to prevent memory leaks and add token change listener
    useEffect(() => {
        const abortController = new AbortController();
        let isMounted = true;
        
        // Function to check for token changes
        const checkToken = () => {
            return localStorage.getItem('accessToken');
        };
        
        let lastKnownToken = checkToken();
        
        const initialFetch = async () => {
            if (!isMounted || abortController.signal.aborted) return;
            console.log('TournamentContext: Starting initial fetch...');
            try {
                await fetchData();
            } catch (error) {
                console.error('TournamentContext: Initial fetch error:', error);
            }
        };

        // Set a small delay to allow components to mount
        const initTimer = setTimeout(() => {
            if (isMounted) {
                initialFetch();
            }
        }, 300);
        
        // Set up interval to check if token has changed
        const tokenCheckInterval = setInterval(() => {
            if (!isMounted) return;
            
            const currentToken = checkToken();
            // Nếu token thay đổi (đăng nhập mới hoặc đăng xuất), cập nhật dữ liệu
            if (currentToken !== lastKnownToken) {
                console.log('TournamentContext: Token changed, refetching data...');
                lastKnownToken = currentToken;
                initialFetch();
            }
        }, 5000); // Kiểm tra mỗi 5 giây

        return () => {
            console.log('TournamentContext: Cleaning up tournament context...');
            isMounted = false;
            abortController.abort();
            clearTimeout(initTimer);
            clearInterval(tokenCheckInterval);
        };
    }, []);

    const value = {
        tournaments,
        seasons,
        isLoading,
        error,
        refetchTournaments: fetchData
    };

    return (
        <TournamentContext.Provider value={value}>
            {children}
        </TournamentContext.Provider>
    );
};

export const useTournamentContext = () => {
    const context = useContext(TournamentContext);
    if (context === undefined) {
        throw new Error('useTournamentContext must be used within a TournamentProvider');
    }
    return context;
};