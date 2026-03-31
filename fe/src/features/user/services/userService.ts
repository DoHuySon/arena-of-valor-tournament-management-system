import { toast } from 'react-toastify';
import axiosInstance from "../../../api/axios";

interface BugReportDTO {
    title: string;
    content: string;
    imageUrl: string | null;
    createdBy: number | null;
}
function dataURLtoFile(dataurl: string, filename: string): File {
    const arr = dataurl.split(',');
    const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
}

const userService = {
    changePassword: async (userId: number, currentPassword: string, newPassword: string) => {
        const res = await axiosInstance.put(`/api/users/${userId}/change-password`, {
            currentPassword,
            newPassword
        });
        return res.data;
    },

    getMyTeams: () => {
        return axiosInstance.get('/api/teams/my-teams');
    },



    getPendingInvites: () => {
        return axiosInstance.get('/api/teams/invites/pending');
    },

    respondToInvite: (inviteId: number | string, action: 'accept' | 'decline') => {
        return axiosInstance.post(`/api/teams/invites/${inviteId}/response`, {
            action
        });
    },

    createTeam: (teamData: { name: string; inviteEmails: string[] }) => {
        return axiosInstance.post('/api/teams', teamData);
    },
    updateProfile: (userId: number, name: string, avatar?: File) => {
        const formData = new FormData();
        formData.append('name', name);
        if (avatar) {
            formData.append('avatar', avatar);
        }

        console.log('Request URL:', `/api/users/${userId}/profile`);
        console.log('Request Data:', {
            name: name,
            avatar: avatar ? avatar.name : 'no avatar'
        });

        return axiosInstance.put(`/api/users/${userId}/profile`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            }
        });
    },

    getProfile: (userId: number) => {
        return axiosInstance.get(`/api/users/${userId}/profile`);
    },

    updateUserInfo: (userId: number, userInfo: any) => {
        const formData = new FormData();

        // Thêm các trường thông tin cơ bản
        formData.append('name', userInfo.name || '');
        formData.append('phoneNumber', userInfo.phoneNumber || '');
        formData.append('gender', userInfo.gender || '');
        formData.append('dateOfBirth', userInfo.dateOfBirth || '');
        formData.append('identityCard', userInfo.identityCard || '');
        formData.append('identityCardIssueDate', userInfo.identityCardIssueDate || '');
        formData.append('identityCardIssuePlace', userInfo.identityCardIssuePlace || '');

        // Thông tin ngân hàng
        formData.append('bankName', userInfo.bankName || '');
        formData.append('bankAccountNumber', userInfo.bankAccountNumber || '');
        formData.append('bankAccountOwnerName', userInfo.bankAccountOwnerName || '');

        // Chuyển đổi base64 thành File object cho ảnh CCCD mặt trước
        if (userInfo.identityCardFrontImage && userInfo.identityCardFrontImage.startsWith('data:image')) {
            const frontImageBlob = dataURLtoFile(userInfo.identityCardFrontImage, 'identity-front.jpg');
            formData.append('identityCardFrontImage', frontImageBlob);
        }

        // Chuyển đổi base64 thành File object cho ảnh CCCD mặt sau
        if (userInfo.identityCardBackImage && userInfo.identityCardBackImage.startsWith('data:image')) {
            const backImageBlob = dataURLtoFile(userInfo.identityCardBackImage, 'identity-back.jpg');
            formData.append('identityCardBackImage', backImageBlob);
        }

        // Chuyển đổi base64 thành File object cho ảnh thẻ sinh viên
        if (userInfo.studentCardImage && userInfo.studentCardImage.startsWith('data:image')) {
            const studentCardBlob = dataURLtoFile(userInfo.studentCardImage, 'student-card.jpg');
            formData.append('studentCardImage', studentCardBlob);
        }

        // Log để debug
        console.log('FormData content:');
        for (let [key, value] of formData.entries()) {
            console.log(key, value instanceof File ? `File: ${value.name}` : value);
        }

        if (userInfo.identityCardFrontImage) {
            formData.append('identityCardFrontImage', userInfo.identityCardFrontImage);
        }
        if (userInfo.identityCardBackImage) {
            formData.append('identityCardBackImage', userInfo.identityCardBackImage);
        }
        if (userInfo.studentCardImage) {
            formData.append('studentCardImage', userInfo.studentCardImage);
        }

        return axiosInstance.put(`/api/users/${userId}/info`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
    },
    getUserInfo: (userId: number) => {
        return axiosInstance.get(`/api/users/${userId}/info`);
    },

    // Team management APIs
    updateTeamMemberRoles: (teamId: string | number, members: { id: string; role: string }[]) => {
        return axiosInstance.put(`/api/teams/${teamId}/members/roles`, {
            members
        });
    },

    inviteTeamMember: (teamId: string | number, email: string) => {
        return axiosInstance.post('/api/teams/invite', {
            email,
            teamId: typeof teamId === 'string' ? parseInt(teamId) : teamId
        });
    },

    removeTeamMember: (teamId: string | number, memberId: string) => {
        return axiosInstance.delete(`/api/teams/${teamId}/member/${memberId}`);
    },

    deleteTeam: (teamId: string | number) => {
        return axiosInstance.delete(`/api/teams/${teamId}`);
    },

    getTeamDetails: (teamId: string | number) => {
        return axiosInstance.get(`/api/teams/${teamId}`);
    },

    leaveTeam: (teamId: string | number) => {
        return axiosInstance.post(`/api/teams/${teamId}/leave`);
    },

    getSuggestedMembers: (teamId?: string | number) => {
        return axiosInstance.get(`/api/suggestions/invitees`, {
            params: { teamId }
        });
    },

    getSentInvitations: (teamId: string | number) => {
        return axiosInstance.get(`/api/teams/${teamId}/sent-invitations`);
    },

    getPendingTournamentInvites: () => {
        return axiosInstance.get('/api/tournament-invitations/pending');
    },

    respondToTournamentInvite: (inviteId: number | string, action: 'accept' | 'decline') => {
        return axiosInstance.post(`/api/tournament-invitations/${inviteId}/respond`, null, {
            params: { action }
        });
    },

    createTournamentInvitation: (teamId: number, userId: number, tournamentId: number) => {
        return axiosInstance.post('/api/tournament-invitations/create', null, {
            params: { teamId, userId, tournamentId }
        });
    },

    cancelTournamentInvitation: (teamId: number, tournamentId: number) => {
        return axiosInstance.post(`/api/tournament-invitations/cancel/${teamId}/${tournamentId}`);
    },

    getTournamentInvitations: (teamId: number, tournamentId: number) => {
        return axiosInstance.get('/api/tournament-invitations', {
            params: { teamId, tournamentId }
        });
    },

    getPendingTournamentInvitations: () => {
        return axiosInstance.get('/api/tournament-invitations/pending');
    },

    respondToTournamentInvitation: (inviteId: number, action: 'accept' | 'decline') => {
        return axiosInstance.post(`/api/tournament-invitations/${inviteId}/respond`, null, {
            params: { action }
        });
    },

    getBanStatus: (userId: number) => {
        return axiosInstance.get(`/api/users/${userId}/ban-status`);
    },

    getAllMyJoinRequests: (userId: number) => {
        return axiosInstance.get(`/api/tournament-waiting-list/user-join-requests`, {
            params: { userId }
        });
    },
    uploadImage: async (
        file: File,
        onProgress?: (progress: number) => void
    ): Promise<string> => {
        try {
            const formData = new FormData();
            formData.append('file', file);
            const token = localStorage.getItem('accessToken');
            const res = await axiosInstance.post('/api/cloudinary/upload', formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data',
                },
                onUploadProgress: (progressEvent) => {
                    if (onProgress && progressEvent.total) {
                        const percentCompleted = Math.round(
                            (progressEvent.loaded * 100) / progressEvent.total
                        );
                        onProgress(percentCompleted);
                    }
                }
            });
            const url = res.data.secure_url || res.data.url || res.data.data?.url || res.data;
            if (!url) {
                throw new Error('Không nhận được URL ảnh từ server');
            }
            return url;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Không thể tải ảnh lên';
            toast.error(message);
            console.error('Upload image failed:', err);
            throw err;
        }
    },
    createBugReport: async (bugReportData: BugReportDTO): Promise<boolean> => {
        try {
            await axiosInstance.post('/api/report', bugReportData);
            return true;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Gửi báo cáo thất bại';
            toast.error(message);
            throw err;
        }
    },

    // Phase 2 APIs - TeamTab Features
    getRecommendedTournaments: (teamId: number, limit: number = 3) => {
        return axiosInstance.get(`/api/tournaments/recommended`, {
            params: { teamId, limit }
        });
    },

    getUpcomingMatches: (teamId: number, limit: number = 3) => {
        return axiosInstance.get(`/api/teams/${teamId}/upcoming-matches`, {
            params: { limit }
        });
    },

    getCurrentTournament: (teamId: number) => {
        return axiosInstance.get(`/api/teams/${teamId}/current-tournament`);
    },

    getPendingJoinRequestsCount: (teamId: number) => {
        return axiosInstance.get(`/api/teams/${teamId}/join-requests/pending/count`);
    },

    getMyTeamHistory: () => {
        return axiosInstance.get('/api/teams/history');
    },

    /**
     * Get user's tournament participations
     * Returns list of tournaments user is registered for (as roster member)
     */
    getUserTournamentParticipations: (userId: number) => {
        return axiosInstance.get(`/api/tournaments/participants/${userId}`);
    },

    /**
     * Get roster members by registration ID
     * Returns list of roster members with email, role, position
     */
    getRosterByRegistration: (registrationId: number) => {
        return axiosInstance.get(`/api/tournament-roster/registration/${registrationId}`);
    },

    checkUnique: (params: { email?: string; phoneNumber?: string; identityCard?: string; excludeUserId?: number }) => {
        return axiosInstance.get('/api/users/check-unique', { params });
    },
};

export default userService;
