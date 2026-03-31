import axiosInstance from "../../../api/axios";
import { RestResponse, PagedResponse } from "../../../types/registration";

export interface UserSearchDTO {
    id: number;
    name: string;
    email: string;
    avatarUrl?: string;
    // Thêm thông tin game stats nếu cần
    rank?: string;
    gameStats?: {
        matchesPlayed: number;
        winRate: number;
    };
}

export interface UserSearchParams {
    keyword: string;
    tournamentId?: number;
    page?: number;
    size?: number;
}

const userSearchService = {
    searchUsers: (params: UserSearchParams) => {
        return axiosInstance.get<RestResponse<PagedResponse<UserSearchDTO>>>(
            `/api/users/search`,
            { params }
        );
    },
    
    searchUsersSimple: (keyword: string, tournamentId?: number) => {
        return axiosInstance.get<RestResponse<UserSearchDTO[]>>(
            `/api/users/search/simple`,
            { params: { keyword, tournamentId } }
        );
    }
};

export default userSearchService;
