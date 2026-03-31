import axiosInstance from "./axios";

export interface TournamentReferee {
    id: number;
    userId: number;
    email: string;
    name: string;
    phoneNumber?: string;
    status: 'ACTIVE' | 'INACTIVE' | 'DISABLED';
    createdAt?: string;
    tournamentId: number;
    tournamentTitle: string;
    totalMatches: number; // Tổng số trận được phân công
}

export interface Match {
    id: number;
    matchOrder: number;
    roundName: string;
    roundNumber: number;
    tournamentTitle: string;
    teamA?: {
        id: number;
        name: string;
        logoUrl?: string;
    };
    teamB?: {
        id: number;
        name: string;
        logoUrl?: string;
    };
    winner?: {
        id: number;
        name: string;
        logoUrl?: string;
    };
    hasWinner: boolean;
}

export interface MatchSchedule {
    id: number;
    match: {
        id: number;
        teamA?: {
            id: number;
            name: string;
            logoUrl?: string;
        };
        teamB?: {
            id: number;
            name: string;
            logoUrl?: string;
        };
        bracketRound: {
            id: number;
            name: string;
            bracketVersion: {
                bracket: {
                    tournament: {
                        id: number;
                        title: string;
                    };
                };
            };
        };
    };
    matchDate: string;
    startTime: string;
    venue?: {
        id: number;
        name: string;
        location: string;
    };
}

export interface AddRefereeRequest {
    email: string;
}

export const tournamentRefereeAPI = {
    getTournamentReferees: async (tournamentId: number): Promise<{ code: number; data: TournamentReferee[]; message?: string }> => {
        const response = await axiosInstance.get(`/api/tournaments/${tournamentId}/referees`);
        return response.data;
    },

    addTournamentReferee: async (tournamentId: number, data: AddRefereeRequest): Promise<{ code: number; data?: TournamentReferee; message?: string }> => {
        const response = await axiosInstance.post(`/api/tournaments/${tournamentId}/referees`, data);
        return response.data;
    },

    getActiveMatchesByReferee: async (tournamentId: number, refereeId: number): Promise<{ code: number; data: Match[]; message?: string }> => {
        const response = await axiosInstance.get(`/api/tournaments/${tournamentId}/referees/${refereeId}/active-matches`);
        return response.data;
    },

    removeRefereeFromTournament: async (tournamentId: number, refereeId: number): Promise<{ code: number; message?: string }> => {
        const response = await axiosInstance.post(`/api/tournaments/${tournamentId}/referees/${refereeId}/remove`);
        return response.data;
    },

    reactivateReferee: async (tournamentId: number, refereeId: number): Promise<{ code: number; message?: string }> => {
        const response = await axiosInstance.post(`/api/tournaments/${tournamentId}/referees/${refereeId}/reactivate`);
        return response.data;
    }
};
