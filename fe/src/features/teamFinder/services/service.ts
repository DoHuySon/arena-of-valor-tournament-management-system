import axiosInstance from "../../../api/axios";
const service = {
    getInfo: async (userId: any, tournamentId: number) => {
        return await axiosInstance.get(`/api/tournament-waiting-list/info`, {
            params: { userId, tournamentId },
        });
    },

    toggleStatus: async (userId: number, tournamentId: number) => {
        return await axiosInstance.post(`/api/tournament-waiting-list/toggle-status`, null, {
            params: { userId, tournamentId },
        });
    },

    updateProfile: async (userId: number, tournamentId: number, profileData: {
        mainPosition: string;
        subPosition: string;
        description: string;
    }) => {
        return await axiosInstance.put(`/api/tournament-waiting-list/update-profile`, profileData, {
            params: { userId, tournamentId },
        });
    },
    getRecruitingTeams: async (userId: number, tournamentId: number) => {
        return await axiosInstance.get(`/api/tournament-waiting-list/recruiting-teams`, {
            params: { userId, tournamentId },
        });
    },
    sendJoinRequest: async (userId: number, teamId: number, tournamentId: number) => {
        return await axiosInstance.post(`/api/tournament-waiting-list/send-join-request`, null, {
            params: { userId, teamId, tournamentId },
        });
    },
    getMyJoinRequests: async (userId: number, tournamentId: number, statuses?: string) => {
        return await axiosInstance.get(`/api/tournament-waiting-list/my-join-requests`, {
            params: { userId, tournamentId, statuses },
        });
    },

    // Tournament invites APIs
    getTournamentInvites: async (userEmail: string, tournamentId: number, statuses?: string) => {
        const params: any = { userEmail, tournamentId };
        // Only include statuses if it's provided and not empty
        if (statuses && statuses.trim()) {
            params.statuses = statuses;
        }
        return await axiosInstance.get(`/api/tournament-waiting-list/tournament-invites`, {
            params,
        });
    },

    acceptTournamentInvite: async (inviteId: number, userEmail: string) => {
        return await axiosInstance.post(`/api/tournament-waiting-list/tournament-invites/${inviteId}/accept`, null, {
            params: { userEmail },
        });
    },

    forceAcceptTournamentInvite: async (inviteId: number, userEmail: string) => {
        return await axiosInstance.post(`/api/tournament-waiting-list/tournament-invites/${inviteId}/force-accept`, null, {
            params: { userEmail },
        });
    },

    declineTournamentInvite: async (inviteId: number, userEmail: string) => {
        return await axiosInstance.post(`/api/tournament-waiting-list/tournament-invites/${inviteId}/decline`, null, {
            params: { userEmail },
        });
    },

    // Cancel join request
    cancelJoinRequest: async (requestId: number, userId: number) => {
        return await axiosInstance.post(`/api/tournament-waiting-list/cancel-join-request/${requestId}`, null, {
            params: { userId },
        });
    },

    // Leave waiting list (hủy đăng ký tham gia)
    leaveWaitingList: async (userId: number, tournamentId: number) => {
        return await axiosInstance.post(`/api/tournament-waiting-list/leave`, null, {
            params: { userId, tournamentId },
        });
    },
};
export default service;
