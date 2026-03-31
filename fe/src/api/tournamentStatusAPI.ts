import axiosInstance from "./axios";

export const tournamentStatusAPI = {
    /**
     * Chuyển trạng thái giải đấu từ REGISTRATION_CLOSE sang ONGOING
     */
    startTournament: async (tournamentId: number) => {
        const response = await axiosInstance.patch(
            `/api/tournaments/${tournamentId}/start`
        );
        return response.data;
    },

    /**
     * Hủy giải đấu - chuyển sang trạng thái CANCELLED
     */
    cancelTournament: async (tournamentId: number, reason: string) => {
        const response = await axiosInstance.post(
            `/api/tournaments/${tournamentId}/cancel`,
            { reason }
        );
        return response.data;
    },

    /**
     * Kết thúc giải đấu - chuyển sang trạng thái FINISHED
     */
    finishTournament: async (tournamentId: number) => {
        const response = await axiosInstance.patch(
            `/api/tournaments/${tournamentId}/finish`
        );
        return response.data;
    },

    /**
     * Kiểm tra xem giải đấu có thể kết thúc không (tất cả matches đã finished)
     */
    canFinishTournament: async (tournamentId: number): Promise<{ canFinish: boolean; totalMatches: number; finishedMatches: number }> => {
        const response = await axiosInstance.get(
            `/api/tournaments/${tournamentId}/can-finish`
        );
        return response.data.data;
    },

    /**
     * Kiểm tra xem giải đấu có thể bắt đầu không (có bracket và lịch thi đấu)
     */
    canStartTournament: async (tournamentId: number): Promise<{ canStart: boolean; message: string }> => {
        const response = await axiosInstance.get(
            `/api/tournaments/${tournamentId}/can-start`
        );
        return response.data.data;
    }
};
