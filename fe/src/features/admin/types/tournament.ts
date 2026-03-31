export interface TournamentParticipation {
    registrationId: number;
    tournamentId: number;
    tournamentTitle: string;
    tournamentBanner: string;
    tournamentStartDate: string;
    tournamentEndDate: string;
    tournamentStatus: string;
    teamName: string;
    teamLogoUrl: string;
    teamId?: number;
    registrationDate: string;
    registrationStatus: 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';
    registrationFee: number;
    isRefunded: boolean;
    adminNotes?: string | null;
    rosterCount: number;
    paymentTransaction: any;
    refundTransaction: any;
}
export interface TournamentWithCreator extends Tournament {
    creatorName?: string;
    creatorEmail?: string;
}

interface TournamentPrize {
    id?: number;
    tournamentId?: number;
    rank: number;
    prizeName: string;
    amount: number;
    description?: string;
}

interface TournamentRegulation {
    id?: number;
    tournamentId?: number;
    ruleTitle: string;
    ruleContent: string;
}

interface TournamentRule {
    id?: number;
    tournamentId?: number;
    ruleKey: string;
    ruleType: string;
    value: string;
    description?: string;
    isRequired: boolean;
    createdAt?: string;
}

interface TournamentTimeline {
    id?: number;
    tournamentId?: number;
    title: string;
    startDate: string;
    endDate: string;
}

export interface Tournament {
    id: number;
    title: string;
    description: string;
    bannerUrl: string;
    startDate: string;
    endDate: string;
    registrationOpenDate?: string;
    registrationCloseDate?: string;
    organizationUnit: string;
    numberOfTeam: number;
    registeredTeamsCount?: number;
    competitionLocation: string;
    registrationFee?: number;
    status: 'PLANNING' | 'UPCOMING' | 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSE' | 'ONGOING' | 'FINISHED' | 'CANCELLED';
    prizes?: TournamentPrize[];
    regulations?: TournamentRegulation[];
    tournamentRules?: TournamentRule[];
    registrationDeadline?: string;
    registeredTeams?: number;
    totalPrize?: number;
    timelines?: TournamentTimeline[];
    prizeDistribution?: { position: string; amount: number; percentage: number }[];
    timeline?: { phase: string; date: string; description: string; completed: boolean }[];
    format?: string;
    gameMode?: string;
    name?: string;
    bannerImage?: string;
    location?: string;
    maxTeams?: number;
    requestDate?: string;
    createdByUserId?: number;
}