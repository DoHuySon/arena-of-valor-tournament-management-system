export interface Tournament {
    id: number;
    title: string;
    description?: string;
    registrationOpenDate: string;
    endDate: string;
    status: 'PLANNING' | 'UPCOMING' | 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSE' | 'ONGOING' | 'FINISHED' | 'CANCELLED';
    seasonId: number;
    organizationUnit?: string;
    season: Season;
    numberOfTeam: number;
    competitionLocation: string;
    bannerUrl?: string;
    prizes?: TournamentPrize[];
    regulations?: TournamentRegulation[];
    timelines?: TournamentTimeline[];
}

export interface Season {
    id: number;
    name: string;
    startDate: string;
    endDate: string;
}

export interface TournamentPrize {
    id?: number;
    tournamentId: number;
    rank: number;
    prizeName: string;
    amount: number;
    description?: string;
}

export interface TournamentRegulation {
    id?: number;
    tournamentId: number;
    ruleTitle: string;
    ruleContent: string;
}

export interface TournamentTimeline {
    id?: number;
    tournamentId: number;
    title: string;
    startDate: string;
    endDate?: string;
}

export interface RestResponse<T> {
    data: T;
    message?: string;
    status: number;
}

// Bracket types
export type SeriesType = 'BO1' | 'BO3' | 'BO5';
export type SeedingMethod = 'RANDOM' | 'RANKED' | 'MANUAL';
export type ByePlacement = 'TOP_SEEDS_ADVANCE' | 'RANDOM';
export type BracketStatus = 'DRAFT' | 'LOCKED' | 'PUBLISHED' | 'COMPLETED';
export type MatchStatus = 'PENDING' | 'SCHEDULED' | 'ONGOING' | 'FINISHED' | 'CANCELED';

export interface BracketRuleDTO {
    tournamentId: number;
    randomSeeding: boolean;
    randomSeed: number;
}

export interface GenerateBracketRequest {
    randomSeeding: boolean;
    randomSeed: number;
}

export interface BracketDTO {
    id: number;
    tournamentId: number;
    name: string;
    seriesType: SeriesType;
    status: BracketStatus;
    totalRounds: number;
}

export interface BracketRoundDTO {
    id: number;
    bracketId: number;
    roundNumber: number;
    isCompleted: boolean;
    totalMatches: number;
    finishedMatches: number;
}

export interface TeamBasicDTO {
    id: number;
    name: string;
}

export interface MatchDTO {
    id: number;
    bracketId: number;
    roundId: number;
    roundNumber: number;
    matchOrder: number;
    teamA?: TeamBasicDTO | null;
    teamB?: TeamBasicDTO | null;
    winnerId?: number | null;
    status: MatchStatus;
}

export interface BracketTreeDTO {
    bracketId: number;
    rounds: Array<{
        roundNumber: number;
        matches: Array<{
            id: number;
            matchOrder: number;
            teamA?: TeamBasicDTO | null;
            teamB?: TeamBasicDTO | null;
            winnerId?: number | null;
        }>;
    }>;
}

export interface BracketSnapshotDTO {
    id: number;
    bracketId: number;
    version: number;
    publicVisible: boolean;
    createdAt: string;
    note?: string;
}