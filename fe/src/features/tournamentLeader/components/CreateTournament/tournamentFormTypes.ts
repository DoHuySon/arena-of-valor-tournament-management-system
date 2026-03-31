// src/features/tournamentLeader/types/tournamentFormTypes.ts
export interface Prize {
    id?: string; // ← useFieldArray yêu cầu id để track
    rank: number;
    prizeName: string;
    amount?: number;
    description?: string;
}

export interface Timeline {
    id?: string;
    title: string;
    startDate: string;
    endDate?: string;
}

export interface Regulation {
    id?: string;
    ruleTitle: string;
    ruleContent: string;
}

export interface Rule {
    id?: string;
    ruleKey: string;
    ruleType: string;
    value: any;
    description?: string;
    isRequired: boolean;
}

// ... TournamentFormData giữ nguyên

export interface TournamentFormData {
    title: string;
    organizationUnit: string;
    numberOfTeam: number;
    season: string;
    ongoingStartDate: string;
    publishDate: string;
    registrationOpenDate: string;
    registrationCloseDate: string;
    endDate: string;
    isRegistrationFeeEnabled: boolean;
    registrationFee?: number;
    competitionLocation: string;
    description?: string;
    bannerUrl: string;
    prizes: Prize[];
    timelines: Timeline[];
    regulations: Regulation[];
    rules: Rule[];
}