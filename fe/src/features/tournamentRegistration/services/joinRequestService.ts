import axiosInstance from "../../../api/axios";
import { RestResponse } from "../../../types/registration";

export interface JoinRequestDTO {
    id: number;
    requesterId: number; // Backend trả về requesterId thay vì playerId
    requesterName: string; // Backend trả về requesterName thay vì playerName
    requesterAvatar?: string; // Backend trả về requesterAvatar thay vì playerAvatar
    teamId?: number;
    tournamentId?: number;
    status?: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'BLOCKED';
    createdAt: string;
    message?: string; // Lời nhắn từ người xin vào
}

export interface RespondToRequestDTO {
    action: 'ACCEPT' | 'REJECT' | 'BLOCK' | 'UNBLOCK';
}

const joinRequestService = {
    /**
     * Lấy danh sách yêu cầu tham gia đang chờ duyệt của một đội
     */
    getPendingRequests: (teamId: number) => {
        return axiosInstance.get<RestResponse<JoinRequestDTO[]>>(
            `/api/tournament-registrations/requests/${teamId}`
        );
    },
    
    /**
     * Phản hồi yêu cầu tham gia (Chấp nhận, Từ chối, Chặn, Bỏ chặn)
     */
    respondToRequest: (requestId: number, action: 'ACCEPT' | 'REJECT' | 'BLOCK' | 'UNBLOCK') => {
        return axiosInstance.post<RestResponse<void>>(
            `/api/tournament-registrations/requests/${requestId}/respond`,
            { action }
        );
    }
};

export default joinRequestService;
