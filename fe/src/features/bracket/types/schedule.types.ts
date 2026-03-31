import { ValidationResult } from './bracket.types';

export type SchedulePhase = 'not-created' | 'editing' | 'published';

export type ScheduleVersionStatus = 'draft' | 'published';

export type ScheduleVersionListItem = {
    id: number;
    version: string;
    official: boolean;
    bracketId: number;
};

export type ScheduleVersion = {
    id: number;
    version: string;
    matchCount: number;
    startDate: string;
    endDate: string;
    timeSlot: 'morning' | 'afternoon' | 'evening' | 'weekend';
    status: ScheduleVersionStatus;
    bracketId?: number;
    ruleConfigId?: number;
    createdAt?: string;
    updatedAt?: string;
};

export type Schedule = {
    matchId: number;
    date: string | null;
    time: string | null;
    location: string | null;
};

export type ScheduleRuleBlackHour = {
    id: number;
    start: string;
    end: string;
};

export type Venue = {
    id: number;
    name: string;
    maxConcurrentMatches: number;
};

// Legacy type for backward compatibility (deprecated)
export type ScheduleRuleVenue = Venue;

export type ScheduleRoundTimeWindow = {
    roundName: string;
    start: string;
    end: string;
    hard?: boolean;
};

export type ScheduleRestBetweenRounds = {
    fromRound: string;
    toRound: string;
    minGapMinutes: number;
};

export type ScheduleRuleWeights = {
    preferEarlier: number;
    preferBalancedVenueUsage: number;
    preferFairRest: number;
};

export type ScheduleRuleConfig = {
    id: number;
    name: string;
    startDate: string;
    endDate: string;
    blackDays: string[];
    workStart: string;
    workEnd: string;
    blackHours: ScheduleRuleBlackHour[];
    venueIds: number[]; // Array of venue IDs
    matchDuration: number;
    maxMatchesPerTeamPerDay: number;
    minRestBetweenRounds: number;
    weights: ScheduleRuleWeights;
};

export type ScheduleVersionPayload = {
    versionId?: number;
    bracketId?: number;
    baseVersionId?: number | null;
    schedules: Schedule[];
    ruleConfigId?: number | null;
};

export type ScheduleVersionSavePayload = {
    versionId: number;
    name?: string;
    tournamentId?: number | null;
    schedules: Schedule[];
    rule: ScheduleRuleConfig;
};

export type ScheduleVersionDetail = {
    rule: ScheduleRuleConfig;
    schedules: Schedule[];
};

export type ScheduleRuleVersion = {
    id: number;
    name: string;
    ruleConfig: ScheduleRuleConfig;
    isOfficial?: boolean;
    isPreview?: boolean;
    createdAt?: string;
    updatedAt?: string;
};

export type ScheduleValidationMap = Record<number, ValidationResult>;

export type PreviewScheduleResponse = {
    schedules: Schedule[];
    validation?: ScheduleValidationMap;
};