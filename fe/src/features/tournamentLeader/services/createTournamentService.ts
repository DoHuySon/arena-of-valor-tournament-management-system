import axiosInstance from "../../../api/axios";

export interface SeasonDTO {
    id: number;
    name: string;
    startDate?: string;
    endDate?: string;
}

export class CreateTournamentService {

    // === HÀM LẤY ID TỪ /me ===
    private async getCurrentUserId(): Promise<number> {
        const response = await axiosInstance.get('/api/users/me');

        const restResponse = response.data;
        if (restResponse.code === 200 && restResponse.data?.id) {
            return restResponse.data.id;
        } else {
            throw new Error(restResponse.message || 'Không lấy được ID người dùng');
        }
    }

    async getSeasons(): Promise<SeasonDTO[]> {
        try {
            const response = await axiosInstance.get('/api/seasons');
            const restResponse = response.data;

            if (restResponse.code === 200 && restResponse.data) {
                return restResponse.data as SeasonDTO[];
            } else {
                throw new Error(restResponse.message || 'Lỗi từ server');
            }
        } catch (error: any) {
            const msg = error.response?.data?.message || error.message;
            console.error('Error fetching seasons:', msg);
            throw new Error(msg || 'Không tải được danh sách mùa giải');
        }
    }

    async createTournament(data: {
        title: string;
        _registrationOpenDate?: string;
        endDate?: string;
        organizationUnit: string;
        bannerUrl: string;
        description: string;
        numberOfTeam: number;
        competitionLocation: string;
        seasonId: number;
        publishDate?: string;
        registrationOpenDate?: string;
        registrationCloseDate?: string;
        registrationFee?: number;
        prizes?: any[];
        timelines?: any[];
        regulations?: any[];
        rules?: any[];
    }) {
        try {
            const userId = await this.getCurrentUserId();

            const payload = {
                ...data,
                createdByUserId: userId
            };
            const response = await axiosInstance.post(
                '/api/tournaments/create',
                payload,
                {
                    headers: { 'Content-Type': 'application/json' }
                }
            );
            return response.data;
        } catch (error: any) {
            if (error.response && error.response.data) {
                throw error.response.data;
            }
            throw {
                code: 500,
                message: 'Không thể kết nối server'
            };
        }
    }


}

export default new CreateTournamentService();
