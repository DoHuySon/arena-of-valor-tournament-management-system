import axiosInstance from "../../../api/axios";
import { toast } from 'react-toastify';
import { User} from "../types/users.ts";
import { TournamentParticipation , TournamentWithCreator, Tournament} from "../types/tournament.ts";
export interface UserInfo {
    id: number;
    name: string;
    email: string;
}
export interface RoleDTO {
    id: number;
    name: string;
}
interface PageResponse<T> {
    content: T[];
    totalPages: number;
    totalElements: number;
    size: number;
    number: number;
    first: boolean;
    last: boolean;
}
export interface BugReportDTO {
    id: number;
    title: string;
    content: string;
    imageUrl: string | null;
    createdAt: string;
    createdBy: number;
    isResponded?: boolean;
    responseContent?: string | null;
    respondedAt?: string | null;
}
export interface TransactionMonthlyRevenue {
    month: number;
    year: number;
    revenue: number;
}
export interface AdminDashboardDTO {
    totalTournaments: number;
    totalSeasons: number;
    ongoingTournaments: number;
    upcomingPublishTournaments: number;
    openRegistrationTournaments: number;
    totalPlayers: number;
    totalRegistrationFees: number;
    bannedPlayers: number;
    monthlyTournamentStats: TournamentMonthlyStats[];
    monthlyRevenueStats: TransactionMonthlyRevenue[];
}
export interface TournamentMonthlyStats {
    month: number;
    year: number;
    count: number;
}
const adminService = {
    getDashboardData: async (): Promise<AdminDashboardDTO | null> => {
        try {
            const res = await axiosInstance.get('/api/admin/dashboard');
            return res.data;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Không thể tải dữ liệu dashboard';
            toast.error(message);
            console.error('Lỗi khi lấy dashboard data:', err);
            return null;
        }
    },
    // ==================== USER MANAGEMENT ====================
    getParticipatedTournaments: async (userId: number): Promise<TournamentParticipation[]> => {
        try {
            const res = await axiosInstance.get(`/api/tournaments/participants/${userId}`);

            const rawData = Array.isArray(res.data) ? res.data : [];

            return rawData.map((item: any) => ({
                registrationId: item.registrationId,
                tournamentId: item.tournamentId,
                tournamentTitle: item.tournamentTitle ?? 'Không có tên',
                tournamentBanner: item.tournamentBanner ?? '',
                tournamentStartDate: item.tournamentStartDate ?? '',
                tournamentEndDate: item.tournamentEndDate ?? '',
                tournamentStatus: item.tournamentStatus ?? 'UNKNOWN',
                teamName: item.teamName ?? 'Chưa có đội',
                teamLogoUrl: item.teamLogoUrl ?? '',
                teamId: item.teamId ?? undefined,
                registrationDate: item.registrationDate ?? '',
                registrationStatus: item.registrationStatus ?? 'PENDING',
                registrationFee: item.registrationFee ?? 0,
                isRefunded: item.isRefunded ?? false,
                adminNotes: item.adminNotes ?? null,
                rosterCount: item.rosterCount ?? 0,
                paymentTransaction: item.paymentTransaction ?? null,
                refundTransaction: item.refundTransaction ?? null,
            }));
        } catch (err: any) {
            const message = err.response?.data?.message || 'Không thể tải lịch sử tham gia giải đấu';
            toast.error(message);
            console.error(`Lỗi lấy participated tournaments của user ${userId}:`, err);
            return [];
        }
    },
    getTournamentsByUserId: async (userId: number): Promise<Tournament[]> => {
        try {
            const res = await axiosInstance.get(`/api/tournaments/tournament-user/${userId}`);
            const rawTournaments = Array.isArray(res.data) ? res.data : [];
            return rawTournaments.map((t: any) => ({
                id: t.id,
                title: t.title ?? '',
                description: t.description ?? '',
                bannerUrl: t.bannerUrl ?? '',
                startDate: t.startDate ?? '',
                endDate: t.endDate ?? '',
                registrationOpenDate: t.registrationOpenDate ?? undefined,
                registrationCloseDate: t.registrationCloseDate ?? undefined,
                organizationUnit: t.organizationUnit ?? '',
                numberOfTeam: t.numberOfTeam ?? 0,
                registeredTeamsCount: t.registeredTeamsCount ?? 0,
                competitionLocation: t.competitionLocation ?? '',
                registrationFee: t.registrationFee ?? 0,
                status: t.status as Tournament['status'],
                requestDate: t.requestDate ?? undefined,
                createdByUserId: t.createdByUserId ?? undefined,
                prizes: Array.isArray(t.prizes) ? t.prizes : [],
                regulations: Array.isArray(t.regulations) ? t.regulations : [],
                tournamentRules: Array.isArray(t.tournamentRules) ? t.tournamentRules : [],
                timelines: Array.isArray(t.timelines) ? t.timelines : [],
                publishDate: t.publishDate ?? undefined,
                seasonId: t.seasonId ?? undefined,
                season: t.season ?? undefined,
            }));
        } catch (err: any) {
            toast.error('Không thể tải danh sách giải đấu đã tổ chức');
            console.error('Lỗi tournament-user:', err);
            return [];
        }
    },

    getUsersByRole: async (roleId: number): Promise<User[]> => {
        try {
            const res = await axiosInstance.get(`/api/users/role/${roleId}`);
            return Array.isArray(res.data) ? res.data : [];
        } catch (err: any) {
            console.error(`Lỗi khi lấy users theo role ${roleId}:`, err);
            toast.error('Không thể tải danh sách người dùng');
            return [];
        }
    },

    getPlayers: async (page: number = 0, size: number = 15) => {
        return adminService.getUsersByRolePaged(1, page, size);
    },

    getTournamentLeaders: async (page: number = 0, size: number = 15) => {
        return adminService.getUsersByRolePaged(3, page, size);
    },
    getUsersByRolePaged: async (
        roleId: number,
        page: number = 0,
        size: number = 15
    ): Promise<PageResponse<User>> => {
        try {
            const res = await axiosInstance.get(`/api/users/role/${roleId}/paged`, {
                params: {
                    page,
                    size,
                    sort: 'id,desc'
                }
            });
            return res.data;
        } catch (err: any) {
            console.error(`Lỗi khi lấy users theo role ${roleId}:`, err);
            toast.error('Không thể tải danh sách người dùng');
            return {
                content: [],
                totalPages: 0,
                totalElements: 0,
                size: size,
                number: page,
                first: true,
                last: true
            };
        }
    },
    getUserInfo: async (userId: number): Promise<UserInfo | null> => {
        try {
            const res = await axiosInstance.get(`/api/users/dto/${userId}`);

            const user = typeof res.data === 'string'
                ? JSON.parse(res.data)
                : res.data;

            return {
                id: user.id,
                name: user.name || 'Không có tên',
                email: user.email || 'Không có email',
            };
        } catch (err: any) {
            console.error(`Lỗi lấy user ID ${userId}:`, err);
            return null;
        }
    },

    updateUser: async (userId: number, userData: Partial<User>): Promise<boolean> => {
        try {
            await axiosInstance.put(`/api/users/${userId}`, userData);
            toast.success('Cập nhật thông tin người dùng thành công');
            return true;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Cập nhật thông tin thất bại';
            toast.error(message);
            console.error('Update user failed:', err);
            return false;
        }
    },

    toggleUserStatus: async (userId: number, accountNonLocked: boolean): Promise<boolean> => {
        try {
            console.log('Sending request:', { userId, accountNonLocked }); // Thêm log này
            const response = await axiosInstance.put(`/api/users/${userId}/active`, {
                accountNonLocked
            });

            console.log('Response:', response.data); // Thêm log này
            toast.success(accountNonLocked ? 'Đã kích hoạt tài khoản' : 'Đã vô hiệu hóa tài khoản');
            return true;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Cập nhật trạng thái thất bại';
            toast.error(message);
            console.error('Toggle user status failed:', err);
            return false;
        }
    },
    updateTournamentLeader: async (
        currentEmail: string,
        newEmail: string,
        newPassword: string
    ): Promise<boolean> => {
        try {
            await axiosInstance.put(`/api/auth/tournament-leaders/${currentEmail}`, {
                email: newEmail,
                password: newPassword
            });
            toast.success('Cập nhật thông tin Tournament Leader thành công');
            return true;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Cập nhật thông tin thất bại';
            toast.error(message);
            console.error('Update tournament leader failed:', err);
            return false;
        }
    },
    createTournamentLeader: async (email: string): Promise<boolean> => {
        try {
            await axiosInstance.post('/api/auth/register-tournament-leader', { email });
            toast.success(`Đã cấp quyền Tournament Leader cho ${email} thành công!`);
            return true;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Cấp quyền Tournament Leader thất bại';
            toast.error(message);
            console.error('Lỗi khi cấp quyền Tournament Leader:', err);
            return false;
        }
    },
    deleteUser: async (userId: number): Promise<boolean> => {
        try {
            await axiosInstance.delete(`/api/users/${userId}`);
            toast.success('Đã xóa người dùng thành công');
            return true;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Xóa người dùng thất bại';
            toast.error(message);
            console.error('Delete user failed:', err);
            return false;
        }
    },
    getRoles: async (): Promise<RoleDTO[]> => {
        try {
            const response = await axiosInstance.get<RoleDTO[]>('/api/roles');
            return Array.isArray(response.data) ? response.data : [];
        } catch (err: any) {
            console.error('Lỗi khi lấy danh sách roles:', err);

            if (err.code !== 'ERR_CANCELED') {
                toast.error('Không thể tải danh sách vai trò');
            }
            return [];
        }
    },
    // ==================== TOURNAMENT MANAGEMENT ====================
    getPendingTournaments: async (): Promise<TournamentWithCreator[]> => {
        try {
            const res = await axiosInstance.get('/api/tournaments/pending-approval');
            const tournaments = Array.isArray(res.data) ? res.data : [];
            const enrichedTournaments = await Promise.all(
                tournaments.map(async (t: any) => {
                    let creatorName = '—';
                    let creatorEmail = '—';

                    if (t.createdByUserId) {
                        try {
                            const userRes = await axiosInstance.get(`/api/users/dto/${t.createdByUserId}`);
                            const userData = userRes.data;

                            // Lấy name và email trực tiếp từ userData
                            creatorName = userData.name || '—';
                            creatorEmail = userData.email || '—';

                            console.log(`User ${t.createdByUserId}:`, {
                                name: creatorName,
                                email: creatorEmail
                            });
                        } catch (err: any) {
                            console.error(`Lỗi lấy user ID ${t.createdByUserId}:`, err.message);
                            creatorName = 'Lỗi tải';
                            creatorEmail = '—';
                        }
                    }
                    return {
                        id: t.id,
                        title: t.title,
                        description: t.description,
                        bannerUrl: t.bannerUrl,
                        startDate: t.startDate,
                        endDate: t.endDate,
                        registrationOpenDate: t.registrationOpenDate,
                        registrationCloseDate: t.registrationCloseDate,
                        organizationUnit: t.organizationUnit,
                        numberOfTeam: t.numberOfTeam,
                        registeredTeamsCount: t.registeredTeamsCount,
                        competitionLocation: t.competitionLocation,
                        registrationFee: t.registrationFee,
                        status: t.status,
                        requestDate: t.requestDate,
                        createdByUserId: t.createdByUserId,
                        creatorName,
                        creatorEmail,
                    } as TournamentWithCreator;
                })
            );
            return enrichedTournaments;
        } catch (err: any) {
            console.error('Lỗi khi gọi API pending tournaments:', err);
            return [];
        }
    },

    getTournamentDetail: async (tournamentId: number): Promise<Tournament | null> => {
        try {
            const res = await axiosInstance.get(`/api/tournaments/${tournamentId}`);
            const data = res.data.data;

            return {
                ...data,
                registeredTeamsCount: data.registeredTeamsCount || 0,
                status: data.status,
            };
        } catch (err: any) {
            toast.error('Không tải được thông tin giải đấu');
            console.error('Lỗi khi lấy chi tiết giải đấu:', err);
            return null;
        }
    },

    updateTournamentStatus: async (
        tournamentId: number,
        status: 'PLANNING' | 'REJECT',
        reason?: string
    ): Promise<boolean> => {
        try {
            const payload: any = { status };
            if (reason?.trim()) {
                payload.reason = reason.trim();
            }
            await axiosInstance.put(`/api/tournaments/status/${tournamentId}`, payload);
            toast.success(
                status === 'PLANNING'
                    ? 'Đã chấp nhận giải đấu thành công!'
                    : 'Đã từ chối giải đấu thành công!'
            );
            return true;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Cập nhật trạng thái thất bại';
            toast.error(message);
            console.error('Update status failed:', err);
            return false;
        }
    },

// ==================== BUG REPORT MANAGEMENT ====================
    getAllBugReports: async (page: number = 0, size: number = 20): Promise<PageResponse<BugReportDTO>> => {
        try {
            const res = await axiosInstance.get('/api/report', {
                params: { page, size }
            });
            return res.data;
        } catch (err: any) {
            //const message = err.response?.data?.message || 'Không thể tải danh sách báo cáo';
            //toast.error(message);
            console.error('Lỗi khi lấy bug reports:', err);
            return {
                content: [],
                totalPages: 0,
                totalElements: 0,
                size: size,
                number: page,
                first: true,
                last: true
            };
        }
    },

    sendBugReportResponse: async (reportId: number, responseText: string, userId: number): Promise<boolean> => {
        try {
            await axiosInstance.post('/api/report/send-email', {
                userId: userId,
                subject: `Phản hồi về báo cáo lỗi #${reportId}`,
                content: responseText,
                bugReportId: reportId
            });
            toast.success('Gửi phản hồi thành công!');
            return true;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Gửi phản hồi thất bại';
            toast.error(message);
            console.error('Lỗi khi gửi phản hồi:', err);
            return false;
        }
    },
};

export default adminService;