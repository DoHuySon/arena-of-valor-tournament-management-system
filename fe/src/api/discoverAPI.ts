import axios from "../api/axios";

export interface DiscoverLocation {
    location: string;
    tournamentCount: number;
}

export interface RecommendedTournament {
    id: number;
    title: string;
    bannerUrl: string;
    status: string;
    startDate: string;
    endDate: string;
    registrationOpenDate: string;
    competitionLocation: string;
    registrationFee: number;
    numberOfTeam: number;
    registeredTeams: number;
    matchReasons: string[];
}

export const discoverAPI = {
    // Lấy danh sách địa điểm
    getLocations: async (): Promise<DiscoverLocation[]> => {
        const response = await axios.get("/api/discover/locations");
        return response.data.data;
    },

    // Lấy gợi ý cho user (nếu có userId)
    getRecommendations: async (userId?: number, limit: number = 12): Promise<RecommendedTournament[]> => {
        const params = new URLSearchParams();
        if (userId) params.append("userId", userId.toString());
        params.append("limit", limit.toString());
        
        const response = await axios.get(`/api/discover/recommendations?${params.toString()}`);
        return response.data.data;
    },

    // Lấy giải đấu theo địa điểm
    getTournamentsByLocation: async (location: string, limit: number = 12): Promise<RecommendedTournament[]> => {
        const response = await axios.get("/api/discover/by-location", {
            params: { location, limit }
        });
        return response.data.data;
    }
};
