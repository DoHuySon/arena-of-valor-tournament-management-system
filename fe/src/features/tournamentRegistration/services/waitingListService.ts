import axiosInstance from "../../../api/axios";
import { PagedResponse, Position, RestResponse, WaitingListPlayer } from "../../../types/registration";

export interface JoinWaitingListRequest {
    position: Position;
    description?: string;
}

export interface GetWaitingListParams {
    page?: number;
    size?: number;
    sort?: string;
    positions?: string; // e.g., "JUNGLE,MID"
    searchTerm?: string;
}

const waitingListService = {

    getWaitingList: (tournamentId: number, params?: GetWaitingListParams) => {
        const queryParams: any = {
            page: params?.page || 0,
            size: params?.size || 100, // Lấy nhiều để có thể phân trang client-side
            sort: params?.sort || 'createdDate,asc'
        };
        if (params?.positions) {
            queryParams.positions = params.positions; // Backend nhận multiple positions
        }
        if (params?.searchTerm) {
            queryParams.searchTerm = params.searchTerm;
        }
        
        return axiosInstance.get<RestResponse<PagedResponse<WaitingListPlayer>>>(
            `/api/tournament-waiting-list/${tournamentId}/list`,
            { params: queryParams }
        );
    },

    getMyWaitingListStatus: (tournamentId: number) => {
        return axiosInstance.get<RestResponse<WaitingListPlayer>>(`/api/tournaments/${tournamentId}/waiting-list/my-status`);
    },

    joinWaitingList: (tournamentId: number, data: JoinWaitingListRequest) => {
        return axiosInstance.post<RestResponse<WaitingListPlayer>>(
            `/api/tournaments/${tournamentId}/waiting-list`,
            data
        );
    },

    leaveWaitingList: (tournamentId: number) => {
        return axiosInstance.post<RestResponse<void>>(
            `/api/tournaments/${tournamentId}/waiting-list/leave`
        );
    },
    isUserInWaitingList: (userId: number, tournamentId: number) => {
        return axiosInstance.get<RestResponse<boolean>>(
            `/api/tournament-waiting-list/is-in-waiting-list`,
            { params: { userId, tournamentId } }
        );
    }
};

export default waitingListService;
