import axiosInstance from "../../../api/axios";

const tournamentService = {
    // Tournament Dashboard APIs
    getDashboardStats: () => {
        return axiosInstance.get("/api/tournament-leader/dashboard/stats");
    },

    getRecentActivities: () => {
        return axiosInstance.get("/api/tournament-leader/dashboard/activities");
    },

    // Tournament Management APIs
    getTournaments: (params?: { page?: number; limit?: number; status?: string }) => {
        return axiosInstance.get("/api/tournament-leader/tournaments", { params });
    },

    getTournamentById: (id: string) => {
        return axiosInstance.get(`/api/tournament-leader/tournaments/${id}`);
    },

    createTournament: (tournamentData: any) => {
        return axiosInstance.post("/api/tournament-leader/tournaments", tournamentData);
    },

    updateTournament: (id: string, tournamentData: any) => {
        return axiosInstance.put(`/api/tournament-leader/tournaments/${id}`, tournamentData);
    },

    deleteTournament: (id: string) => {
        return axiosInstance.delete(`/api/tournament-leader/tournaments/${id}`);
    },

    // Tournament Participants APIs
    getTournamentParticipants: (tournamentId: string) => {
        return axiosInstance.get(`/api/tournament-leader/tournaments/${tournamentId}/participants`);
    },

    addParticipant: (tournamentId: string, participantData: any) => {
        return axiosInstance.post(`/api/tournament-leader/tournaments/${tournamentId}/participants`, participantData);
    },

    removeParticipant: (tournamentId: string, participantId: string) => {
        return axiosInstance.delete(`/api/tournament-leader/tournaments/${tournamentId}/participants/${participantId}`);
    },

    // Tournament Matches APIs
    getTournamentMatches: (tournamentId: string) => {
        return axiosInstance.get(`/api/tournament-leader/tournaments/${tournamentId}/matches`);
    },

    createMatch: (tournamentId: string, matchData: any) => {
        return axiosInstance.post(`/api/tournament-leader/tournaments/${tournamentId}/matches`, matchData);
    },

    updateMatch: (tournamentId: string, matchId: string, matchData: any) => {
        return axiosInstance.put(`/api/tournament-leader/tournaments/${tournamentId}/matches/${matchId}`, matchData);
    },

    updateMatchResult: (tournamentId: string, matchId: string, resultData: any) => {
        return axiosInstance.put(`/api/tournament-leader/tournaments/${tournamentId}/matches/${matchId}/result`, resultData);
    },

    // Tournament Schedule APIs
    getTournamentSchedule: (tournamentId: string) => {
        return axiosInstance.get(`/api/tournament-leader/tournaments/${tournamentId}/schedule`);
    },

    updateTournamentSchedule: (tournamentId: string, scheduleData: any) => {
        return axiosInstance.put(`/api/tournament-leader/tournaments/${tournamentId}/schedule`, scheduleData);
    },
};

export default tournamentService;