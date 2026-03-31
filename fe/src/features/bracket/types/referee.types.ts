export type TournamentRefereeStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING' | string;

export type TournamentRefereeDTO = {
    id: number;
    userId: number | null;
    email: string;
    name: string;
    phoneNumber: string;
    status: TournamentRefereeStatus;
    tournamentId: number;
    tournamentTitle: string;
    createdAt: string;
};

export type MatchRefereeDTO = {
    matchId: number;
    tournamentRefereeId: number | null;
    refereeName?: string | null;
    phoneNumber?: string | null;
};

export type RefereePreviewResponse = {
    assignments: MatchRefereeDTO[];
};

