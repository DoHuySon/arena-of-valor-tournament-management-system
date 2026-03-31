import axiosInstance from '../../../api/axios';
import { MatchDetailDTO, MatchDetailUpdatePayload, EditMatchResultPayload, MatchAuditLog, MatchReportDTO, UpdateScorePayload } from '../types';
import { isConflictError } from '../../../utils/conflictHandler';
import { toast } from 'react-toastify';

const unwrap = <T>(payload: any): T => {
    if (!payload) return payload;
    if (payload.data !== undefined) return payload.data;
    return payload;
};

export const matchApiService = {
    async getMatchDetail(matchId: number): Promise<MatchDetailDTO> {
        const { data } = await axiosInstance.get(`/api/matches/${matchId}`);
        return unwrap<MatchDetailDTO>(data);
    },

    async updateMatchDetail(matchId: number, payload: MatchDetailUpdatePayload): Promise<MatchDetailDTO> {
        const { data } = await axiosInstance.put(`/api/matches/${matchId}`, payload);
        return unwrap<MatchDetailDTO>(data);
    },

    async editMatchResult(matchId: number, payload: EditMatchResultPayload): Promise<MatchDetailDTO> {
        try {
            const { data } = await axiosInstance.put(`/api/matches/${matchId}/edit-result`, payload);
            return unwrap<MatchDetailDTO>(data);
        } catch (error: any) {
            if (isConflictError(error)) {
                // Auto refresh khi có conflict
                const { data } = await axiosInstance.get(`/api/matches/${matchId}`);
                const refreshed = unwrap<MatchDetailDTO>(data);
                toast.warning(error?.response?.data?.message || 
                    "Kết quả trận đấu đã được cập nhật. Đã tự động làm mới dữ liệu.");
                return refreshed;
            }
            throw error;
        }
    },

    async getMatchAuditLogs(matchId: number): Promise<MatchAuditLog[]> {
        const { data } = await axiosInstance.get(`/api/matches/${matchId}/audit-logs`);
        return unwrap<MatchAuditLog[]>(data);
    },

    async getMatchReports(matchId: number): Promise<MatchReportDTO[]> {
        const { data } = await axiosInstance.get(`/api/matches/${matchId}/reports`);
        return unwrap<MatchReportDTO[]>(data);
    },

    async markReportAsRead(reportId: number, isRead?: boolean): Promise<MatchReportDTO> {
        const params = isRead !== undefined ? { isRead } : {};
        const { data } = await axiosInstance.post(`/api/reports/${reportId}/mark-read`, {}, { params });
        return unwrap<MatchReportDTO>(data);
    },

    async markAllReportsAsRead(matchId: number): Promise<{ success: boolean; markedCount: number }> {
        const { data } = await axiosInstance.post(`/api/matches/${matchId}/reports/mark-all-read`);
        return unwrap<{ success: boolean; markedCount: number }>(data);
    },

    // Check-in team (dùng chung API với Referee)
    async checkInTeam(matchId: number, registrationId: number): Promise<MatchDetailDTO> {
        // Gọi API check-in chung với Referee
        await axiosInstance.post('/api/referee/check-in/confirm', { registrationId, matchId });
        // Sau khi check-in xong, reload match detail để lấy thông tin mới nhất
        const { data } = await axiosInstance.get(`/api/matches/${matchId}`);
        return unwrap<MatchDetailDTO>(data);
    },

    // Forfeit team / Disqualify (dùng chung API với Referee)
    async forfeitTeam(matchId: number, registrationId: number, reason: string): Promise<MatchDetailDTO> {
        // Gọi API disqualify chung với Referee
        await axiosInstance.post('/api/referee/check-in/disqualify', { registrationId, matchId, reason });
        // Sau khi disqualify xong, reload match detail để lấy thông tin mới nhất
        const { data } = await axiosInstance.get(`/api/matches/${matchId}`);
        return unwrap<MatchDetailDTO>(data);
    },

    // Start match (dùng chung API với Referee)
    async startMatch(matchId: number): Promise<MatchDetailDTO> {
        try {
            // Gọi API start match chung với Referee
            await axiosInstance.post(`/api/referee/matches/${matchId}/start`);
            // Sau khi start xong, reload match detail để lấy thông tin mới nhất
            const { data } = await axiosInstance.get(`/api/matches/${matchId}`);
            return unwrap<MatchDetailDTO>(data);
        } catch (error: any) {
            if (isConflictError(error)) {
                // Auto refresh khi có conflict
                const { data } = await axiosInstance.get(`/api/matches/${matchId}`);
                const refreshed = unwrap<MatchDetailDTO>(data);
                toast.warning(error?.response?.data?.message || 
                    "Trận đấu đã được cập nhật. Đã tự động làm mới dữ liệu.");
                return refreshed;
            }
            throw error;
        }
    },

    // Update score during match (dùng chung API với Referee)
    async updateScore(matchId: number, payload: UpdateScorePayload, evidenceImages?: File[], evidenceText?: string): Promise<MatchDetailDTO> {
        try {
            // Gọi API update result - CHỈ CẬP NHẬT ĐIỂM, KHÔNG XÁC ĐỊNH WINNER
            await axiosInstance.post('/api/referee/matches/result', {
                matchId,
                scoreA: payload.scoreA,
                scoreB: payload.scoreB,
            });

            // Nếu có bằng chứng (ảnh hoặc text), gọi API save-result
            if (evidenceImages && evidenceImages.length > 0 || evidenceText) {
                const formData = new FormData();
                formData.append('matchId', matchId.toString());

                if (evidenceImages && evidenceImages.length > 0) {
                    evidenceImages.forEach((image) => {
                        formData.append('resultImages', image);
                    });
                }

                if (evidenceText) {
                    formData.append('refereeNote', evidenceText);
                }

                await axiosInstance.post('/api/referee/matches/save-result', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
            }

            // Reload match detail
            const { data } = await axiosInstance.get(`/api/matches/${matchId}`);
            return unwrap<MatchDetailDTO>(data);
        } catch (error: any) {
            if (isConflictError(error)) {
                // Auto refresh khi có conflict
                const { data } = await axiosInstance.get(`/api/matches/${matchId}`);
                const refreshed = unwrap<MatchDetailDTO>(data);
                toast.warning(error?.response?.data?.message || 
                    "Tỉ số đã được cập nhật. Đã tự động làm mới dữ liệu.");
                return refreshed;
            }
            throw error;
        }
    },

    // Finish match (dùng chung API với Referee)
    async finishMatch(matchId: number): Promise<MatchDetailDTO> {
        try {
            // Lấy thông tin hiện tại để tính winner
            const currentDetail = await this.getMatchDetail(matchId);
            const scoreA = currentDetail.teamA?.score ?? 0;
            const scoreB = currentDetail.teamB?.score ?? 0;

            let winnerId: number;
            let finishType: 'NORMAL' | 'DOUBLE_FORFEIT' | 'KNOCKOUT' = 'NORMAL';

            // Kiểm tra nếu có đội bỏ giải
            const teamADisqualified = currentDetail.teamACheckedIn === false;
            const teamBDisqualified = currentDetail.teamBCheckedIn === false;

            if (teamADisqualified && teamBDisqualified) {
                // Cả 2 đội bỏ giải
                finishType = 'DOUBLE_FORFEIT';
                winnerId = 0; // Không có winner
            } else if (teamADisqualified) {
                // Team A bỏ giải, Team B thắng
                winnerId = currentDetail.teamB!.id;
                finishType = 'KNOCKOUT';
            } else if (teamBDisqualified) {
                // Team B bỏ giải, Team A thắng
                winnerId = currentDetail.teamA!.id;
                finishType = 'KNOCKOUT';
            } else {
                // Bình thường - so sánh tỉ số
                winnerId = scoreA > scoreB ? currentDetail.teamA!.id : currentDetail.teamB!.id;
            }

            // Gọi API finish match chung với Referee
            await axiosInstance.post(`/api/referee/matches/${matchId}/finish`, {
                winnerId: finishType === 'DOUBLE_FORFEIT' ? null : winnerId,
                finishType,
                scoreA,
                scoreB,
            });

            // Sau khi finish xong, reload match detail
            const { data } = await axiosInstance.get(`/api/matches/${matchId}`);
            return unwrap<MatchDetailDTO>(data);
        } catch (error: any) {
            if (isConflictError(error)) {
                // Auto refresh khi có conflict
                const { data } = await axiosInstance.get(`/api/matches/${matchId}`);
                const refreshed = unwrap<MatchDetailDTO>(data);
                toast.warning(error?.response?.data?.message || 
                    "Trận đấu đã được cập nhật. Đã tự động làm mới dữ liệu.");
                return refreshed;
            }
            throw error;
        }
    },
};
