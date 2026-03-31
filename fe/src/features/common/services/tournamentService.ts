import axiosInstance from "../../../api/axios";

const tournamentService = {
    getRecentTournaments: () => {
        return axiosInstance.get('/api/tournaments/recent');
    },
    getUpcomingTournaments: () => {
        return axiosInstance.get('/api/tournaments/upcoming');
    },
    getFinishedTournaments: () => {
        return axiosInstance.get('/api/tournaments/finished');
    },
    getAllTournaments: () => {
        return axiosInstance.get('/api/tournaments/all');
    },
    getTournamentById: (id: number) => {
        return axiosInstance.get(`/api/tournaments/${id}`);
    },
    getBanners: () => {
        return axiosInstance.get('/api/tournaments/banners');
    },
    getTournamentChampion: (id: number) => {
        return axiosInstance.get(`/api/tournaments/${id}/champion`);
    },
    getRecommendedForTeam: (teamId: number) => {
        return axiosInstance.get('/api/tournaments/recommended', {
            params: { teamId }
        });
    }
};

export default tournamentService;
