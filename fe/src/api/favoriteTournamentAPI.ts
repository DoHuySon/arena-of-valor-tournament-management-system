import axiosInstance from "./axios";

export interface FavoriteTournamentResponse {
    code: number;
    message: string;
    data?: any;
}

export interface TournamentWishlistDTO {
    id: number;
    userId: number;
    tournamentId: number;
    tournamentTitle: string;
    tournamentBannerUrl?: string;
    startDate: string;
    endDate: string;
    registrationOpenDate: string;
    status: string;
    organizationUnit?: string;
    numberOfTeam: number;
    competitionLocation?: string;
    registrationFee?: number;
    registeredTeamsCount?: number;
    totalPrize?: number;
}

export const favoriteTournamentAPI = {
    /**
     * Toggle favorite status for a tournament
     * @param userId - User ID
     * @param tournamentId - Tournament ID
     */
    toggleFavorite: async (userId: number, tournamentId: number): Promise<boolean> => {
        const response = await axiosInstance.post<FavoriteTournamentResponse>(`/api/wishlist/toggle`, {
            userId,
            tournamentId
        });
        return response.data.data; // Returns true if added, false if removed
    },

    /**
     * Check if tournament is favorited by user
     * @param userId - User ID
     * @param tournamentId - Tournament ID
     */
    isFavorited: async (userId: number, tournamentId: number): Promise<boolean> => {
        const response = await axiosInstance.get<FavoriteTournamentResponse>(`/api/wishlist/check`, {
            params: { userId, tournamentId }
        });
        return response.data.data;
    },

    /**
     * Get all favorite tournaments for a user
     * @param userId - User ID
     */
    getUserFavorites: async (userId: number): Promise<TournamentWishlistDTO[]> => {
        const response = await axiosInstance.get<FavoriteTournamentResponse>(`/api/wishlist/user/${userId}`);
        return response.data.data;
    },

    /**
     * Remove favorite
     * @param userId - User ID
     * @param tournamentId - Tournament ID
     */
    removeFavorite: async (userId: number, tournamentId: number): Promise<void> => {
        await axiosInstance.delete(`/api/wishlist`, {
            data: { userId, tournamentId }
        });
    }
};
