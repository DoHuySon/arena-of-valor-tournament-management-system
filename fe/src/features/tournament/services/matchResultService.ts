import axiosInstance from "../../../api/axios";

export interface TeamInfo {
    registrationId: number;
    teamName: string;
    logoUrl?: string;
}

export interface MatchResult {
    matchId: number;
    teamA?: TeamInfo;
    teamB?: TeamInfo;
    scoreA: number;
    scoreB: number;
    roundName?: string;
    roundNumber?: number;
    status: "pending" | "running" | "finished" | "waiting";
    statusDisplay: string;
    scheduledTime?: string;
    actualStartTime?: string;
    actualEndTime?: string;
    winnerId?: number;
    winnerName?: string;
    isBye: boolean;
    isThirdPlace: boolean;
    format?: string;
    matchOrder?: number;
}

export interface GlobalMatchResult extends MatchResult {
    tournamentId: number;
    tournamentName: string;
    tournamentStatus: string;
}

const matchResultService = {
    async getTournamentMatches(tournamentId: number): Promise<MatchResult[]> {
        const { data } = await axiosInstance.get(
            `/api/tournaments/${tournamentId}/matches`
        );
        return data?.data || [];
    },

    /**
     * Get all matches across all tournaments with optional status filtering.
     * Much more efficient than fetching tournaments then matches separately.
     *
     * @param statuses Optional array of statuses to filter by (e.g., ['running', 'pending'])
     * @returns Array of matches with tournament info included
     */
    async getGlobalMatches(statuses?: Array<"running" | "pending" | "finished" | "waiting">): Promise<GlobalMatchResult[]> {
        const params = statuses && statuses.length > 0
            ? { status: statuses.join(',') }
            : {};

        const { data } = await axiosInstance.get('/api/matches/global', { params });
        return data?.data || [];
    },
};

export default matchResultService;
