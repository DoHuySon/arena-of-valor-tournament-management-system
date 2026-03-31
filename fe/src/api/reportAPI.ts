import axios from "../api/axios";

export interface ReportDTO {
  id: number;
  userId: number;
  userName: string;
  userAvatar?: string;
  refereeId: number;
  refereeName: string;
  tournamentRegistrationId: number;
  teamName: string;
  matchId: number | null;
  matchInfo: string | null;
  tournamentId: number;
  tournamentTitle: string;
  type: string; // CHECK_IN, IN_MATCH
  reason: string;
  evidenceUrl: string | null;
  createdDate: string;
  status: string; // PENDING, TOURNAMENT_LEADER_APPROVED, TOURNAMENT_LEADER_REJECTED, ESCALATED, ADMIN_APPROVED, ADMIN_REJECTED
  tournamentLeaderReviewed: boolean;
  tournamentLeaderReviewedDate: string | null;
  tournamentLeaderReviewedByName: string | null;
  tournamentLeaderComment: string | null;
  escalatedToAdmin: boolean;
  escalatedDate: string | null;
  escalationReason: string | null;
  adminReviewed: boolean;
  adminReviewedDate: string | null;
  adminReviewedByName: string | null;
  adminComment: string | null;
  banId: number | null;
  banScope: string | null; // TOURNAMENT_LEADER, ADMIN
  banExpireDate: string | null;
  isTeamReport?: boolean; // True if this is part of a team report
  teamReportCount?: number; // Number of members in the team report
  teamReportGroupId?: string; // Unique identifier to group team reports together
  teamMemberNames?: string[]; // List of all team member names for team reports
}

export interface BanDTO {
  id: number;
  userId: number;
  userName: string;
  userAvatar?: string;
  refereeId?: number;
  refereeName?: string;
  reportId: number | null;
  tournamentId: number | null;
  tournamentName: string | null;
  scope: string; // TOURNAMENT_LEADER, ADMIN
  status: string; // ACTIVE, EXPIRED, REVOKED
  expireDate: string | null;
  banDurationText: string | null;
  createdDate: string;
  createdBy: string;
  revokedDate: string | null;
  revokedByName: string | null;
  revokeReason: string | null;
}

export interface CreateReportRequest {
  userId: number;
  tournamentRegistrationId: number;
  matchId: number;
  type: string; // CHECK_IN or IN_MATCH
  reason: string;
}

export interface CreateTeamReportRequest {
  registrationId: number;
  matchId: number;
  type: string; // IN_MATCH only
  reason: string;
}

export interface ReviewReportRequest {
  comment: string;
  escalationReason?: string; // Only for escalate action
  banDurationDays?: number; // Only for approve action (null = permanent)
}

// Referee APIs
export const createTeamReport = async (
  request: CreateTeamReportRequest,
  evidenceFile?: File
): Promise<ReportDTO[]> => {
  const formData = new FormData();
  formData.append("registrationId", request.registrationId.toString());
  formData.append("matchId", request.matchId.toString());
  formData.append("type", request.type);
  formData.append("reason", request.reason);
  if (evidenceFile) {
    formData.append("evidenceFile", evidenceFile);
  }

  const response = await axios.post("/api/reports/team", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const createReport = async (
  request: CreateReportRequest,
  evidenceFile?: File
): Promise<ReportDTO> => {
  const formData = new FormData();
  formData.append("userId", request.userId.toString());
  formData.append("tournamentRegistrationId", request.tournamentRegistrationId.toString());
  
  // Only append matchId if it exists and is greater than 0
  if (request.matchId && request.matchId > 0) {
    formData.append("matchId", request.matchId.toString());
  }
  
  formData.append("type", request.type);
  formData.append("reason", request.reason);
  if (evidenceFile) {
    formData.append("evidenceFile", evidenceFile);
  }

  const response = await axios.post("/api/reports", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

// Tournament Leader APIs
export const getPendingReportsForTournamentLeader = async (): Promise<ReportDTO[]> => {
  const response = await axios.get("/api/reports/tournament-leader/pending");
  return response.data;
};

export const getReviewedReportsForTournamentLeader = async (): Promise<ReportDTO[]> => {
  const response = await axios.get("/api/reports/tournament-leader/reviewed");
  return response.data;
};

export const countPendingReportsForTournamentLeader = async (): Promise<number> => {
  const response = await axios.get("/api/reports/tournament-leader/pending/count");
  return response.data;
};

export const approveReportByTournamentLeader = async (
  reportId: number,
  request: ReviewReportRequest
): Promise<ReportDTO> => {
  const response = await axios.post(
    `/api/reports/tournament-leader/${reportId}/approve`,
    request
  );
  return response.data;
};

export const rejectReportByTournamentLeader = async (
  reportId: number,
  request: ReviewReportRequest
): Promise<ReportDTO> => {
  const response = await axios.post(
    `/api/reports/tournament-leader/${reportId}/reject`,
    request
  );
  return response.data;
};

export const escalateReportToAdmin = async (
  reportId: number,
  request: ReviewReportRequest
): Promise<ReportDTO> => {
  const response = await axios.post(
    `/api/reports/tournament-leader/${reportId}/escalate`,
    request
  );
  return response.data;
};

// Admin APIs
export const getEscalatedReportsForAdmin = async (): Promise<ReportDTO[]> => {
  const response = await axios.get("/api/reports/admin/escalated");
  return response.data;
};

export const getReviewedReportsByAdmin = async (): Promise<ReportDTO[]> => {
  const response = await axios.get("/api/reports/admin/reviewed");
  return response.data;
};

export const countEscalatedReportsForAdmin = async (): Promise<number> => {
  const response = await axios.get("/api/reports/admin/escalated/count");
  return response.data;
};

export const approveReportByAdmin = async (
  reportId: number,
  request: ReviewReportRequest
): Promise<ReportDTO> => {
  const response = await axios.post(
    `/api/reports/admin/${reportId}/approve`,
    request
  );
  return response.data;
};

export const rejectReportByAdmin = async (
  reportId: number,
  request: ReviewReportRequest
): Promise<ReportDTO> => {
  const response = await axios.post(
    `/api/reports/admin/${reportId}/reject`,
    request
  );
  return response.data;
};

// Ban Management APIs
export const getBannedPlayersByTournamentLeader = async (): Promise<BanDTO[]> => {
  const response = await axios.get("/api/reports/tournament-leader/banned-players");
  return response.data;
};

export const getAllBannedPlayers = async (): Promise<BanDTO[]> => {
  const response = await axios.get("/api/admin/bans");
  return response.data;
};

export const revokeBan = async (banId: number, reason: string): Promise<void> => {
  await axios.post(`/api/reports/tournament-leader/bans/${banId}/revoke`, { reason });
};

// Search users by email
export const searchUsersByEmail = async (emailQuery: string): Promise<{ id: number; email: string; name: string; avatarUrl?: string }[]> => {
  const response = await axios.get("/api/users/search", {
    params: { email: emailQuery }
  });
  return response.data;
};

// Manual ban user by tournament leader
export interface ManualBanRequest {
  userEmail: string;
  reason: string;
  banDurationDays?: number; // undefined = permanent
}

export const manualBanUser = async (
  request: ManualBanRequest,
  evidenceFiles: File[]
): Promise<BanDTO> => {
  const formData = new FormData();
  formData.append("userEmail", request.userEmail);
  formData.append("reason", request.reason);
  
  if (request.banDurationDays !== undefined) {
    formData.append("banDurationDays", request.banDurationDays.toString());
  }
  
  // Append all evidence files
  evidenceFiles.forEach((file) => {
    formData.append(`evidenceFiles`, file);
  });

  const response = await axios.post("/api/reports/tournament-leader/manual-ban", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};
