/**
 * Shared types for Tournament feature
 */

export interface Season {
    id: number;
    name: string;
    startDate: string;
    endDate: string;
    status?: 'ACTIVE' | 'INACTIVE' | 'UPCOMING';
    tournamentCount?: number;
}


export interface TournamentPrize {
    id?: number;
    tournamentId?: number;
    rank: number;
    prizeName: string;
    amount: number;
    description?: string;
}

export interface TournamentRegulation {
    id?: number;
    tournamentId?: number;
    ruleTitle: string;
    ruleContent: string;
}

export interface TournamentRule {
    id?: number;
    tournamentId?: number;
    ruleKey: string;
    ruleType: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'DATE' | 'ENUM' | 'ARRAY';
    value: string;
    description?: string;
    isRequired: boolean;
    createdAt?: string;
}

export interface TournamentTimeline {
    id?: number;
    tournamentId?: number;
    title: string;
    startDate: string;
    endDate?: string;
}

export interface TournamentRoster {
    id: number;
    userId: number;
    userName: string;
    userEmail: string;
    userAvatar?: string;
    realName: string;
    gameId: string;
    role: string;
}

export interface TransactionInfo {
    id: number;
    amount: number;
    transactionNo?: string;
    payDate?: string;
    status: string;
    transactionType: string;
    createdAt: string;
    expireDate?: string;
}

export interface TournamentRegistration {
    id: number;
    tournamentId: number;
    tournamentTitle: string;
    teamName: string;
    teamId?: number;
    registrationDate: string;
    status: 'PENDING' | 'RECRUITING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';
    adminNotes?: string;
    registrationFee?: number;
    isRefunded?: boolean;
    roster?: TournamentRoster[];
    rosterCount?: number;
    paymentTransaction?: TransactionInfo;
    refundTransaction?: TransactionInfo;
}

export type TournamentStatus =
    | "PLANNING"
    | "UPCOMING"
    | "REGISTRATION_OPEN"
    | "REGISTRATION_CLOSE"
    | "ONGOING"
    | "FINISHED"
    | "CANCELLED";

export interface Tournament {
    id?: number;
    title: string;
    ongoingStartDate: string;
    endDate: string;
    publishDate: string;
    registrationOpenDate: string;
    registrationCloseDate: string;
    status: TournamentStatus;
    organizationUnit?: string;
    bannerUrl?: string;
    description?: string;
    numberOfTeam?: number;
    competitionLocation?: string;
    registrationFee?: number;
    registeredTeamsCount?: number;
    seasonId: number;
    season?: Season;
    bannerFile?: File;
    prizes?: TournamentPrize[];
    regulations?: TournamentRegulation[];
    tournamentRules?: TournamentRule[];
    timelines?: TournamentTimeline[];
    createdByUserId?: number;
}

export type TabType = 'info' | 'prizes' | 'regulations' | 'rules' | 'timeline' | 'registrations' | 'bracket' | 'matches' | 'referees';

// Hook-related types
export interface StatusConfig {
    title: string;
    color: string;
    badgeColor: string;
    borderColor: string;
}
