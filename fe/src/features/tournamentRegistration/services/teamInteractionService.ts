import axiosInstance from "../../../api/axios";
import { RestResponse, InteractionHistoryDTO } from "../../../types/registration";

const teamInteractionService = {
    getHistory: (teamId: number, tournamentId: number) => {
        return axiosInstance.get<RestResponse<InteractionHistoryDTO[]>>(
            `/api/teams/${teamId}/interactions`, {
                params: { tournamentId }
            }
        );
    }
};

export default teamInteractionService;