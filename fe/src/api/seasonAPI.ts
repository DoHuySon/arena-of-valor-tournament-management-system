import axiosInstance from './axios';

export interface Season {
    id: number;
    name: string;
    startDate: string;
    endDate: string;
    tournamentCount?: number;
}

export interface SeasonFormData {
    name: string;
    startDate: string;
    endDate: string;
}

const seasonAPI = {
    // Lấy tất cả mùa giải
    getAllSeasons: async (): Promise<Season[]> => {
        const response = await axiosInstance.get('/api/seasons');
        return response.data.data;
    },

    // Tạo mùa giải mới
    createSeason: async (data: SeasonFormData): Promise<Season> => {
        const response = await axiosInstance.post('/api/seasons', data);
        return response.data.data;
    },

    // Cập nhật mùa giải
    updateSeason: async (id: number, data: SeasonFormData): Promise<Season> => {
        const response = await axiosInstance.put(`/api/seasons/${id}`, data);
        return response.data.data;
    },

    // Xóa mùa giải
    deleteSeason: async (id: number): Promise<void> => {
        await axiosInstance.delete(`/api/seasons/${id}`);
    },

    // Kiểm tra xem có thể xóa mùa giải không (trả về số lượng giải đấu)
    checkCanDelete: async (id: number): Promise<{ canDelete: boolean; tournamentCount: number; message?: string }> => {
        try {
            const response = await axiosInstance.get(`/api/seasons/${id}/can-delete`);
            return response.data.data || response.data;
        } catch (error: any) {
            // If endpoint doesn't exist, fall back to checking tournamentCount from season data
            const season = await seasonAPI.getAllSeasons().then(seasons => seasons.find(s => s.id === id));
            const count = season?.tournamentCount || 0;
            return {
                canDelete: count === 0,
                tournamentCount: count,
                message: count > 0 ? `Không thể xóa mùa giải vì có ${count} giải đấu đang sử dụng` : undefined
            };
        }
    },

    // Kiểm tra endDate có hợp lệ không khi cập nhật
    validateEndDate: async (id: number, endDate: string): Promise<{ valid: boolean; message?: string }> => {
        try {
            const response = await axiosInstance.post(`/api/seasons/${id}/validate-end-date`, { endDate });
            return response.data.data || response.data;
        } catch (error: any) {
            // Return error message from backend
            return {
                valid: false,
                message: error.response?.data?.message || 'Ngày kết thúc không hợp lệ'
            };
        }
    },
};

export default seasonAPI;
