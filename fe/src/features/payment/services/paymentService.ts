import axiosInstance from "../../../api/axios";
import { RestResponse } from "../../../types/registration";

const paymentService = {
    createPaymentForRegistration: async (
        tournamentId: number,
        teamId: number
    ): Promise<RestResponse<string>> => {
        const response = await axiosInstance.post<RestResponse<string>>(
            `/payment/url`,
            null,
            {
                params: {
                    tournamentId,
                    teamId,
                },
            }
        );
        return response.data;
    },
    createPaymentTokenForRegistration: async (
        tournamentId: number,
        teamId: number
    ): Promise<RestResponse<string>> => {
        const response = await axiosInstance.post<RestResponse<string>>(
            `/payment/token`,
            null,
            {
                params: {
                    tournamentId,
                    teamId,
                },
            }
        );
        return response.data;
    },

    /**
     * ⭐ Cancel transaction khi user hủy thanh toán
     * 
     * Backend endpoint: POST /payment/cancel
     * Params: tournamentId, teamId
     * 
     * Backend sẽ:
     * 1. Tìm transaction PENDING
     * 2. Đánh dấu CANCELLED
     * 3. Giải phóng slot reservation
     */
    cancelTransaction: async (
        tournamentId: number,
        teamId: number
    ): Promise<RestResponse<void>> => {
        const response = await axiosInstance.post<RestResponse<void>>(
            `/payment/cancel`,
            null,
            {
                params: {
                    tournamentId,
                    teamId,
                },
            }
        );
        return response.data;
    },
};

export default paymentService;
