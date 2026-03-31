import axiosInstance from '../../../api/axios';
import { MatchRefereeDTO, RefereePreviewResponse, TournamentRefereeDTO } from '../types/referee.types';

const buildTournamentEndpoint = (tournamentId?: number | null) => {
    if (!tournamentId) {
        throw new Error('Missing tournamentId');
    }
    return `/api/tournaments/referees/${tournamentId}`;
};

const buildMatchRefereeEndpoint = (tournamentId?: number | null, bracketId?: number | null) => {
    if (!tournamentId || !bracketId) {
        throw new Error('Missing tournamentId or bracketId');
    }
    return `${buildTournamentEndpoint(tournamentId)}/match-referees`;
};

const unwrap = <T>(payload: any): T => {
    if (!payload) return payload;
    if (payload.data !== undefined) return payload.data;
    return payload;
};

export const refereeApiService = {
    async loadTournamentReferees(tournamentId?: number | null): Promise<TournamentRefereeDTO[]> {
        const { data } = await axiosInstance.get(`${buildTournamentEndpoint(tournamentId)}`);
        return unwrap<TournamentRefereeDTO[]>(data);
    },

    async loadMatchReferees(
        tournamentId?: number | null,
        bracketId?: number | null
    ): Promise<MatchRefereeDTO[]> {
        const { data } = await axiosInstance.get(buildMatchRefereeEndpoint(tournamentId, bracketId));
        return unwrap<MatchRefereeDTO[]>(data);
    },

    async saveMatchReferees(params: {
        tournamentId?: number | null;
        bracketId?: number | null;
        assignments: MatchRefereeDTO[];
    }): Promise<MatchRefereeDTO[]> {
        const { tournamentId, bracketId, assignments } = params;
        const { data } = await axiosInstance.put(buildMatchRefereeEndpoint(tournamentId, bracketId), {
            assignments,
        });
        const unwrapped = unwrap<any>(data);
        // Response có cấu trúc { assignments: [...] }
        return unwrapped?.assignments || unwrapped || [];
    },

    async previewMatchReferees(params: {
        tournamentId?: number | null;
        bracketId?: number | null;
        assignments?: MatchRefereeDTO[];
    }): Promise<RefereePreviewResponse> {
        const { tournamentId, bracketId, assignments } = params;
        const { data } = await axiosInstance.post(
            `${buildMatchRefereeEndpoint(tournamentId, bracketId)}/preview`,
            {
                assignments,
            }
        );
        return unwrap<RefereePreviewResponse>(data);
    },
};

