import { BracketTree, BracketConfig, BracketVersion, Team, BracketPhase } from '../types';
import axiosInstance from '../../../api/axios';
import { TournamentStatus } from '../contexts';

export const bracketApiService = {
    // load bracket metadata theo tournament - chỉ trả về metadata, không có tree/poolTeams
    async loadBracketFromTournament(
        tournamentId: number
    ): Promise<{
        bracketId: number;
        phase: BracketPhase;
        currentVersionId?: number | null;
        currentScheduleVersionId?: number | null;
        isBracketPublished?: boolean;
        isLockedBracketVersion?: boolean;
        isSchedulePublished?: boolean;
        bracketAutoPublishAt?: string | null;
        scheduleAutoPublishAt?: string | null;
        bracketAutoPublishStatus?: string | null;
        scheduleAutoPublishStatus?: string | null;
        bracketAutoPublishMessage?: string | null;
        scheduleAutoPublishMessage?: string | null;
    }> {

        const response = await axiosInstance.get(`/api/tournaments/brackets/${tournamentId}`);
        const apiData = response.data.data || response.data;
        return apiData;
    },

    //DONE
    async loadTournamentStatus(tournamentId: number): Promise<TournamentStatus> {
        const response = await axiosInstance.get(`/api/tournaments/${tournamentId}/status`);
        // API trả về: { data: "REGISTRATION_OPEN" } - status là string trực tiếp
        return response.data.data || response.data;
    },

    // load base tree từ server
    async loadBaseTree(teamCount: number): Promise<{ tree: BracketTree; poolTeams: Team[] }> {

        const response = await axiosInstance.get(`/api/brackets/base?teamCount=${teamCount}`);
        const apiData = response.data.data || response.data;
        return apiData;
    },

    // preview bracket với config
    async previewBracket(
        tournamentId: number | undefined,
        config: BracketConfig,
        versionId?: number
    ): Promise<{ tree: BracketTree; poolTeams: Team[] }> {

        const query = versionId ? `?versionId=${versionId}` : '';
        const response = await axiosInstance.post(
            `/api/tournaments/brackets/${tournamentId}/preview-with-config${query}`,
            config
        );
        const apiData = response.data.data || response.data;
        return apiData;
    },

    // save bracket version
    async saveBracket(
        tournamentId: number | undefined,
        config: BracketConfig,
        tree: BracketTree | null,
        poolTeams: Team[]
    ): Promise<{ version: BracketVersion; tree: BracketTree; poolTeams: Team[]; currentVersionId?: number }> {
        if (!tree) {
            throw new Error('Cannot save bracket without tree data');
        }

        const response = await axiosInstance.post(
            `/api/tournaments/brackets/${tournamentId}/versions`,
            {
                config,
                tree,
                poolTeams,
            }
        );
        const apiData = response.data.data || response.data;
        return apiData;
    },

    // load bracket versions
    async loadVersions(tournamentId?: number): Promise<BracketVersion[]> {
        const endpoint = tournamentId
            ? `/api/tournaments/brackets/${tournamentId}/versions`
            : '/api/brackets/versions';
        const response = await axiosInstance.get(endpoint);
        const apiData = response.data.data || response.data;
        return Array.isArray(apiData) ? apiData : [];
    },



    // load bracket by version id
    async loadVersion(
        versionId: number,
        tournamentId?: number
    ): Promise<{ tree: BracketTree; poolTeams: Team[]; config: BracketConfig }> {

        const endpoint = tournamentId
            ? `/api/tournaments/brackets/${tournamentId}/versions/${versionId}`
            : `/api/brackets/versions/${versionId}`;
        const response = await axiosInstance.get(endpoint);
        const apiData = response.data.data || response.data;
        return apiData;
    },

    // update bracket version
    async updateVersion(
        versionId: number,
        tournamentId: number | undefined,
        config: BracketConfig,
        tree: BracketTree,
        poolTeams: Team[]
    ): Promise<{ version: BracketVersion; tree: BracketTree; poolTeams: Team[]; currentVersionId?: number }> {
        const endpoint = `/api/tournaments/brackets/${tournamentId}/versions/${versionId}`;
        const response = await axiosInstance.put(endpoint, {
            config,
            tree,
            poolTeams,
        });
        const apiData = response.data.data || response.data;
        return apiData;
    },

    // lock bracket
    async lockBracket(tournamentId: number | undefined, bracketId: number): Promise<void> {

        const endpoint = tournamentId
            ? `/api/tournaments/brackets/${tournamentId}/${bracketId}/lock`
            : `/api/brackets/${bracketId}/lock`;
        await axiosInstance.post(endpoint);
    },

    // publish bracket
    async publishBracket(tournamentId: number | undefined, bracketVersionId: number): Promise<void> {
        if (!tournamentId) {
            throw new Error('Missing tournamentId');
        }
        const endpoint = `/api/tournaments/brackets/${tournamentId}/publish?bracketVersionId=${bracketVersionId}`;
        await axiosInstance.post(endpoint);
    },

    // set current bracket version
    async setCurrentBracketVersion(tournamentId: number, bracketVersionId: number): Promise<void> {
        const endpoint = `/api/tournaments/brackets/${tournamentId}/versions/${bracketVersionId}/set-current`;
        await axiosInstance.put(endpoint);
    },

    async setAutoPublishConfig(
        tournamentId: number,
        payload: {
            bracketAutoPublishAt?: string | null;
            scheduleAutoPublishAt?: string | null;
            clearBracketAutoPublish?: boolean;
            clearScheduleAutoPublish?: boolean;
        }
    ) {
        const { data } = await axiosInstance.put(
            `/api/tournaments/brackets/${tournamentId}/auto-publish`,
            payload
        );
        return data?.data ?? data;
    },

    async loadAvailableTeams(tournamentId?: number): Promise<Team[]> {

        const endpoint = tournamentId
            ? `/api/tournaments/brackets/${tournamentId}/teams`
            : '/api/brackets/teams';
        const response = await axiosInstance.get(endpoint);
        const apiData = response.data.data || response.data;
        return Array.isArray(apiData) ? apiData : [];
    },

    // save bracket state (tree + schedules) - dùng khi tournament đang diễn ra
    async saveBracketState(
        tournamentId: number | undefined,
        bracketId: number,
        data: { tree: BracketTree; schedules: any[] }
    ): Promise<void> {
        if (!tournamentId) {
            await axiosInstance.put(`/api/brackets/${bracketId}/state`, data);
            return;
        }

        await axiosInstance.put(`/api/tournaments/brackets/${tournamentId}/${bracketId}/save`, data);
    },
};