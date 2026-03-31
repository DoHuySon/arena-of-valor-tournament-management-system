import axios from "./axios";

export interface TeamCheckInDTO {
  id: number;
  teamId: number;
  teamName: string;
  teamLeaderName: string;
  matchId: number;
  matchInfo: string;
  tournamentId: number;
  tournamentTitle: string;
  checkInStatus: "PENDING" | "CHECKED_IN" | "DISQUALIFIED";
  checkInTime?: string;
  checkInBy?: string;
  checkInByName?: string;
  disqualifyReason?: string;
  scheduledTime: string;
  checkInDeadline: string;
}

export interface CheckInRequest {
  teamId: number;
  matchId: number;
}

export interface DisqualifyRequest {
  teamId: number;
  matchId: number;
  reason: string;
}

// Lấy danh sách đội cần check-in cho trọng tài
export const getTeamsForCheckIn = async (
  tournamentId?: number,
  matchId?: number
): Promise<TeamCheckInDTO[]> => {
  const params: any = {};
  if (tournamentId) params.tournamentId = tournamentId;
  if (matchId) params.matchId = matchId;
  
  const response = await axios.get("/api/check-in/teams", { params });
  return response.data;
};

// Check-in đội
export const checkInTeam = async (request: CheckInRequest): Promise<void> => {
  await axios.post("/api/check-in", request);
};

// Bỏ giải (disqualify) đội
export const disqualifyTeam = async (request: DisqualifyRequest): Promise<void> => {
  await axios.post("/api/check-in/disqualify", request);
};

// Lấy lịch sử check-in
export const getCheckInHistory = async (
  tournamentId: number
): Promise<TeamCheckInDTO[]> => {
  const response = await axios.get(`/api/check-in/history/${tournamentId}`);
  return response.data;
};
