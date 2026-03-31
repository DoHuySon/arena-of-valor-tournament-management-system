// Types cho Public Bracket View (read-only)

export type PublicTeam = {
    id: number;
    name: string;
    logoUrl?: string;
};

export type PublicBracketTreeNode = {
    id: number;
    roundNumber: number;
    teamA: PublicTeam | null;
    teamB: PublicTeam | null;
    scoreA?: number | null;
    scoreB?: number | null;
    state: 'pending' | 'waiting' | 'running' | 'finished';
    winnerId?: number | null;
    finishType?: 'NORMAL' | 'DOUBLE_FORFEIT' | 'KNOCKOUT' | 'BYE' | null;
    leftChild?: PublicBracketTreeNode;
    rightChild?: PublicBracketTreeNode;
    isBye?: boolean;
};

export type PublicBracketTree = {
    totalTeams: number;
    totalRounds: number;
    byeCount: number;
    root: PublicBracketTreeNode;
};

export type PublicSchedule = {
    matchId: number;
    date: string | null;
    time: string | null;
    location: string | null;
};

export type MatchLiveState = {
    scoreA?: number | null;
    scoreB?: number | null;
    state?: 'pending' | 'waiting' | 'running' | 'finished';
    winnerId?: number | null;
    finishType?: 'NORMAL' | 'DOUBLE_FORFEIT' | 'KNOCKOUT' | 'BYE' | null;
};

export type TournamentStatus = 
    | 'PENDING_APPROVAL' 
    | 'PLANNING' 
    | 'UPCOMING' 
    | 'REGISTRATION_OPEN' 
    | 'REGISTRATION_CLOSE' 
    | 'ONGOING' 
    | 'FINISHED' 
    | 'CANCELLED';

export type BracketPublishStatus = {
    // Publish status
    isBracketPublished: boolean;
    isSchedulePublished: boolean;
    publishedBracketVersionId?: number | null;
    publishedScheduleVersionId?: number | null;
    
    // Tournament metadata
    tournamentId: number;
    tournamentName: string;
    tournamentStatus: TournamentStatus;
    startDate?: string | null;
    endDate?: string | null;
    registrationOpenDate?: string | null;
    organizationUnit?: string | null;
    competitionLocation?: string | null;
    bannerUrl?: string | null;
};

export type ViewMode = 'horizontal' | 'split';
export type BranchDirection = 'left' | 'right' | 'root';

