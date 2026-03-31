import axiosInstance from '../../../api/axios';
import {
    Schedule,
    ScheduleRuleConfig,
    ScheduleVersionDetail,
    ScheduleVersionListItem,
    ScheduleVersionSavePayload,
} from '../types/schedule.types';

type CreateVersionParams = {
    tournamentId?: number | null;
    bracketId?: number | null;
    baseVersionId?: number | null;
    name?: string | null;
    rule?: ScheduleRuleConfig | null;
    schedules?: Schedule[];
};

const buildBaseEndpoint = (tournamentId?: number | null, bracketId?: number | null) => {
    if (!tournamentId || !bracketId) {
        throw new Error('Missing tournamentId or bracketId');
    }
    return `/api/tournaments/${tournamentId}/brackets/${bracketId}/schedule-versions`;
};

const unwrap = <T>(payload: any): T => {
    if (!payload) return payload;
    if (payload.data !== undefined) return payload.data;
    return payload;
};

export const scheduleApiService = {
    async loadScheduleVersions(
        tournamentId?: number | null,
        bracketId?: number | null
    ): Promise<ScheduleVersionListItem[]> {
        const { data } = await axiosInstance.get(buildBaseEndpoint(tournamentId, bracketId));
        return unwrap<ScheduleVersionListItem[]>(data);
    },

    async loadScheduleVersion(
        versionId: number,
        tournamentId?: number | null,
        _bracketId?: number | null // Not used in endpoint, kept for consistency
    ): Promise<ScheduleVersionDetail> {
        if (!tournamentId) {
            throw new Error('Missing tournamentId');
        }
        const { data } = await axiosInstance.get(
            `/api/tournaments/${tournamentId}/schedules/${versionId}`
        );
        return unwrap<ScheduleVersionDetail>(data);
    },

    async createScheduleVersion(params: CreateVersionParams): Promise<ScheduleVersionDetail> {
        const { tournamentId, bracketId, ...payload } = params;
        const { data } = await axiosInstance.post(
            buildBaseEndpoint(tournamentId, bracketId),
            payload
        );
        return unwrap<ScheduleVersionDetail>(data);
    },

    async cloneScheduleVersion(
        params: CreateVersionParams & { sourceVersionId: number }
    ): Promise<ScheduleVersionDetail> {
        const { tournamentId, bracketId, sourceVersionId, ...payload } = params;
        const { data } = await axiosInstance.post(
            `${buildBaseEndpoint(tournamentId, bracketId)}/${sourceVersionId}/clone`,
            payload
        );
        return unwrap<ScheduleVersionDetail>(data);
    },

    async saveScheduleVersion(
        payload: ScheduleVersionSavePayload
    ): Promise<ScheduleVersionDetail> {
        const tournamentId = payload.tournamentId;
        const scheduleVersionId = payload.versionId;
        const body = {
            name: payload.name,
            schedules: payload.schedules,
            rule: payload.rule,
        };
        const { data } = await axiosInstance.put(
            `/api/tournaments/${tournamentId}/schedules/${scheduleVersionId}`,
            body
        );
        return unwrap<ScheduleVersionDetail>(data);
    },

    async publishScheduleVersion(
        versionId: number,
        tournamentId?: number | null
    ): Promise<ScheduleVersionDetail> {
        const { data } = await axiosInstance.post(
            `/api/tournaments/${tournamentId}/schedules/${versionId}/publish`
        );
        return unwrap<ScheduleVersionDetail>(data);
    },

    async previewSchedule(
        rule: ScheduleRuleConfig,
        tournamentId?: number | null,
        bracketId?: number | null
    ): Promise<ScheduleVersionDetail> {
        if (!tournamentId || !bracketId) {
            throw new Error('Missing tournamentId or bracketId');
        }
        const { data } = await axiosInstance.post(
            `/api/tournaments/${tournamentId}/brackets/${bracketId}/preview-schedule-with-config`,
            rule
        );
        return unwrap<ScheduleVersionDetail>(data);
    },

    // set current schedule version
    async setCurrentScheduleVersion(tournamentId: number, scheduleVersionId: number): Promise<void> {
        if (!tournamentId) {
            throw new Error('Missing tournamentId');
        }
        const endpoint = `/api/tournaments/${tournamentId}/schedules/${scheduleVersionId}/set-current`;
        await axiosInstance.put(endpoint);
    },
};

