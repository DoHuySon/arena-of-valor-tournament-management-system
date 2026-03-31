import axiosInstance from "../../../api/axios";
import { RestResponse, TournamentRosterDTO } from "../../../types/registration";

const tournamentRosterService = {
  /**
   * Lấy danh sách roster của một registration
   */
  getRosterByRegistration: async (
    registrationId: number
  ): Promise<RestResponse<TournamentRosterDTO[]>> => {
    const response = await axiosInstance.get<RestResponse<TournamentRosterDTO[]>>(
      `/api/tournament-roster/registration/${registrationId}`
    );
    return response.data;
  },

  /**
   * Cập nhật Game ID cho roster member
   */
  updateGameId: async (
    rosterId: number,
    gameId: string
  ): Promise<RestResponse<string>> => {
    const response = await axiosInstance.put<RestResponse<string>>(
      `/api/tournament-roster/${rosterId}/game-id`,
      { gameId }
    );
    return response.data;
  },
};

export default tournamentRosterService;
