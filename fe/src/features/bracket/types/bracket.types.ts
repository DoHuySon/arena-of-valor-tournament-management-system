export type MatchState = 'pending' | 'waiting' | 'running' | 'finished';

export type Team = {
    id: number;
    name: string;
    // NOTE: score is kept here for backward compatibility but
    // live scores should be handled at match level (scoreA/scoreB)
    score?: number;
    seedNumber?: number | null;
};

export type MatchFinishType = 'NORMAL' | 'DOUBLE_FORFEIT' | 'KNOCKOUT' | 'BYE';

// Payload FE gửi lên BE khi trọng tài cập nhật kết quả trận
export type MatchUpdatePayload = {
    scoreA?: number | null;
    scoreB?: number | null;
    state?: MatchState;
    winnerId?: number | null;
    finishType?: MatchFinishType | null;
};

export type BracketTreeNode = {
    id: number;
    roundNumber: number;
    teamA: Team | null;
    teamB: Team | null;

    // live match data at node level
    scoreA?: number | null;
    scoreB?: number | null;
    state: MatchState;
    winnerId?: number | null;
    finishType?: MatchFinishType | null;

    isBye?: boolean;
    error?: string | null;
    warning?: string | null;

    leftChild?: BracketTreeNode;
    rightChild?: BracketTreeNode;
};

export type BracketTree = {
    totalTeams: number;
    totalRounds: number;
    byeCount: number;
    root: BracketTreeNode;
};

export type BracketPhase = 'EDITING_BRACKET' | 'EDITING_SCHEDULE' | 'LOCKED' | 'FINISHED';

export type ValidationResult = {
    error?: string;
    warning?: string;
};

export type Match = {
    id: number;
    round: number;
    teamA: Team | null;
    teamB: Team | null;

    // live match data at flattened level
    scoreA?: number | null;
    scoreB?: number | null;
    state: MatchState;
    winnerId?: number | null;
    finishType?: MatchFinishType | null;

    error?: string | null;
    warning?: string | null;
    childMatchIds?: number[];
};

export type AutoPublishConfigPayload = {
    bracketAutoPublishAt?: string | null;
    scheduleAutoPublishAt?: string | null;
    clearBracketAutoPublish?: boolean;
    clearScheduleAutoPublish?: boolean;
};