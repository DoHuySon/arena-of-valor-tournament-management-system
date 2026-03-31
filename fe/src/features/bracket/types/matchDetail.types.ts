import type { MatchFinishType, MatchState } from './bracket.types';

// Audit Action Types
export type AuditAction =
    | 'MATCH_START'
    | 'SCORE_UPDATE'
    | 'MATCH_FINISH'
    | 'EDIT_RESULT'
    | 'REPORT_ISSUE'
    | 'AUTO_ADVANCE';

// Match Audit Log
export type MatchAuditLog = {
    id: number;
    matchId: number;
    matchInfo: string;
    userId: number;
    userName: string;
    userAvatar: string | null;
    actorName: string;
    actorRole: string;
    action: AuditAction;
    actionDescription: string | null;
    reason: string | null;
    timestamp: string; // ISO 8601
    reportId?: number | null;
    matchResultId?: number | null;
    tournamentId: number;
    tournamentTitle: string;
};

// Edit Match Result Payload (Full - có thể chỉnh score, finishType, winner)
export type EditMatchResultPayload = {
    scoreA: number | null;
    scoreB: number | null;
    winnerId: number | null;
    finishType: MatchFinishType;
    reason?: string | null;
};

export type MatchTeamDetail = {
    id: number;
    name: string;
    score?: number | null;
    registrationId?: number | null;
};

export type MatchScheduleDetail = {
    date: string | null;
    time: string | null;
    location: string | null;
};

export type MatchRefereeDetail = {
    id: number;
    name: string;
    phoneNumber?: string | null;
};

export type MatchRefereeHistoryEntry = {
    id: number;
    refereeName: string;
    submittedAt: string;
    note?: string | null;
    action?: string | null;
};

export type MatchReportDTO = {
    id: number;
    reason: string; // Lý do báo cáo
    evidenceUrl: string | null; // URL bằng chứng (nếu có)
    registrationId: number | null; // ID của đội vi phạm (TournamentRegistration)
    createdDate: string; // ISO 8601 format
    isRead?: boolean; // NEW: Trạng thái đã đọc
};

export type MatchPermissions = {
    canEditSchedule: boolean;
    canEditResult?: boolean; // Có thể hiệu chỉnh đầy đủ (score, finishType, winner) - khi match cha chưa running
    canEditScoreOnly?: boolean; // Chỉ có thể hiệu chỉnh tỉ số - khi match cha đã running
    canCheckIn?: boolean; // Cho phép check-in đội
    canForfeit?: boolean; // Cho phép xác nhận đội bỏ thi đấu
    canStartMatch?: boolean; // Cho phép bắt đầu trận đấu
    canUpdateScore?: boolean; // Cho phép ghi điểm trong khi trận đang diễn ra
    canFinishMatch?: boolean; // Cho phép kết thúc trận đấu
};

// Team Check-in Status (giống Referee)
export type TeamCheckInStatus = 'PENDING' | 'CHECKED_IN' | 'DISQUALIFIED';

// Team Check-in Info (cho MatchModal)
export type TeamCheckInInfo = {
    status: TeamCheckInStatus;
    checkInTime?: string | null;
    checkInBy?: string | null;
    checkInByName?: string | null; // Tên trọng tài check-in
    disqualifyReason?: string | null; // Lý do bỏ giải (rename từ forfeitReason)
};

export type MatchDetailDTO = {
    id: number;
    roundNumber: number;
    state: MatchState;
    finishType?: MatchFinishType | null;
    teamA?: MatchTeamDetail | null;
    teamB?: MatchTeamDetail | null;
    winnerId?: number | null;
    schedule?: MatchScheduleDetail | null;
    referee?: MatchRefereeDetail | null;
    refereeHistory?: MatchRefereeHistoryEntry[]; // FE hiện tại không dùng, BE có thể trả hoặc bỏ qua
    permissions?: MatchPermissions;
    unreadReportCount?: number;
    // Check-in info - backend trả về boolean
    teamACheckedIn?: boolean;
    teamBCheckedIn?: boolean;
    // Alternative: full check-in info (nếu backend implement đầy đủ)
    teamACheckIn?: TeamCheckInInfo | null;
    teamBCheckIn?: TeamCheckInInfo | null;
};

export type MatchDetailUpdatePayload = {
    scoreA?: number | null;
    scoreB?: number | null;
    winnerId?: number | null;
    state?: MatchState;
    finishType?: MatchFinishType | null;
    schedule?: {
        date?: string | null;
        time?: string | null;
        location?: string | null;
    };
    tournamentRefereeId?: number | null;
};

// Update Score Payload
export type UpdateScorePayload = {
    scoreA: number;
    scoreB: number;
};

