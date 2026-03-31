import axios from "../api/axios";

export interface RefereeMatch {
  matchId: number;
  scheduleId: number;
  tournamentTitle: string;
  teamAName: string;
  teamBName: string;
  teamAId: number | null;
  teamBId: number | null;
  teamARegistrationId: number | null;
  teamBRegistrationId: number | null;
  teamALogo: string | null;
  teamBLogo: string | null;
  matchDate: string;
  startTime: string;
  endTime: string;
  venueName: string | null;
  venueAddress: string | null;
  matchStatus: string;
  scheduleStatus: string;
  roundNumber: number;
  roundName: string;
  bracketRoundId: number;
  winnerId: number | null;
  winnerName: string | null;
  scoreA: number | null;
  scoreB: number | null;
  isBye: boolean;
  teamACheckedIn: boolean;
  teamBCheckedIn: boolean;
  teamACheckInStatus?: string;  // PENDING, CHECKED_IN, DISQUALIFIED
  teamBCheckInStatus?: string;  // PENDING, CHECKED_IN, DISQUALIFIED
}

export interface MatchResultRequest {
  matchId: number;
  scoreA: number;
  scoreB: number;
  winnerId?: number; // Optional - chỉ được gửi khi finish match, không gửi khi chỉ ghi điểm
  resultImageUrl?: string;
  refereeNote?: string;
}

export interface FinishMatchRequest {
  winnerId: number;
  finishType: "NORMAL" | "DOUBLE_FORFEIT" | "KNOCKOUT";
  scoreA?: number;
  scoreB?: number;
}

export interface SaveMatchResultRequest {
  matchId: number;
  resultImage?: File;
  resultImages?: File[];
  refereeNote?: string;
}

export interface MatchResultList {
  id: number;
  gameNumber: number;
  resultImageUrl: string | null;
  resultImageUrls?: string[]; // Support multiple images
  refereeNote: string | null;
  submittedAt: string;
}

export interface TeamRosterMember {
  rosterId: number;
  userId: number;
  realName: string;
  inGameName: string;
  gameId: string;
  position: string;
  role: string;
  userAvatar: string | null;
  isBanned: boolean;
  banStatus?: string; // ACTIVE, EXPIRED, REVOKED
  banReason?: string;
  banStartDate?: string;
  banEndDate?: string;
  banDuration?: string;
  checkInStatus?: string; // PENDING, CHECKED_IN, DISQUALIFIED
  checkInTime?: string;
  checkInBy?: string;
  email?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  identityCard?: string;
  identityCardIssueDate?: string;
  identityCardIssuePlace?: string;
  identityCardFrontImage?: string;
  identityCardBackImage?: string;
  studentCardImage?: string;
  reportStatus?: string;
}

export interface BanDTO {
  id: number;
  userId: number;
  userName: string;
  userAvatar: string | null;
  refereeId: number;
  refereeName: string;
  status: string; // PENDING, APPROVED, REJECTED
  expireDate: string | null;
  description: string;
  evidenceUrl: string | null;
  createdDate: string;
  approvedDate: string | null;
  approvedBy: number | null;
  approvedByName: string | null;
}

export interface TeamCheckIn {
  registrationId: number;
  teamId: number;
  teamName: string;
  teamLogo: string | null;
  tournamentId: number;
  tournamentTitle: string;
  registrationStatus: string;
  memberCount: number;
  bannedCount?: number; // Số thành viên bị cấm
  checkInStatus?: "PENDING" | "CHECKED_IN" | "DISQUALIFIED";
  checkInTime?: string;
  checkInBy?: string;
  checkInByName?: string;
  disqualifyReason?: string;
}

export interface CheckInTeamRequest {
  registrationId: number;
  matchId?: number;
}

export interface DisqualifyTeamRequest {
  registrationId: number;
  matchId?: number;
  reason: string;
}

export interface MemberCheckIn {
  rosterId: number;
  userId: number;
  realName: string;
  inGameName: string;
  gameId: string;
  position: string;
  role: string;
  userAvatar: string | null;
  email: string;
  phoneNumber: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  identityCard: string | null;
  identityCardIssueDate: string | null;
  identityCardIssuePlace: string | null;
  identityCardFrontImage: string | null;
  identityCardBackImage: string | null;
  studentCardImage: string | null;
  isBanned: boolean;
  isCheckedIn: boolean;
  banStatus?: string; // PENDING, APPROVED, REJECTED, NORMAL
  banReason?: string;
  banStartDate?: string;
  banEndDate?: string;
  banDuration?: string;
  reportStatus?: string; // ĐANG_CHỜ, ĐÃ_XỬ_LÝ, TỪ_CHỐI
}

export const getMyMatches = async (): Promise<RefereeMatch[]> => {
  const response = await axios.get("/api/referee/matches");
  return response.data;
};

export const startMatch = async (matchId: number): Promise<void> => {
  await axios.post(`/api/referee/matches/${matchId}/start`);
};

export const finishMatch = async (matchId: number, request: FinishMatchRequest): Promise<void> => {
  await axios.post(`/api/referee/matches/${matchId}/finish`, request);
};

export const updateMatchResult = async (
  request: MatchResultRequest
): Promise<void> => {
  await axios.post("/api/referee/matches/result", request);
};

export const saveMatchResult = async (
  request: SaveMatchResultRequest
): Promise<void> => {
  const formData = new FormData();
  formData.append("matchId", request.matchId.toString());
  
  // Support multiple images
  if (request.resultImages && request.resultImages.length > 0) {
    // Append all images with the same key "resultImages"
    request.resultImages.forEach((image) => {
      formData.append("resultImages", image);
    });
  } else if (request.resultImage) {
    // Single image fallback
    formData.append("resultImage", request.resultImage);
  }
  
  if (request.refereeNote) {
    formData.append("refereeNote", request.refereeNote);
  }
  await axios.post("/api/referee/matches/save-result", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

export const getMatchResults = async (
  matchId: number
): Promise<MatchResultList[]> => {
  const response = await axios.get<MatchResultList[]>(
    `/api/referee/matches/${matchId}/results`
  );
  return response.data;
};

export const getTeamRoster = async (
  teamId: number
): Promise<TeamRosterMember[]> => {
  const response = await axios.get(`/api/referee/teams/${teamId}/roster`);
  return response.data;
};

export const getTeamsForCheckIn = async (): Promise<TeamCheckIn[]> => {
  const response = await axios.get("/api/referee/check-in/teams");
  return response.data;
};

export const getTeamsForCheckInByDate = async (date: string): Promise<TeamCheckIn[]> => {
  const response = await axios.get("/api/referee/check-in/teams/by-date", {
    params: { date }
  });
  return response.data;
};

export const getTeamMembersForCheckIn = async (
  registrationId: number
): Promise<MemberCheckIn[]> => {
  const response = await axios.get(
    `/api/referee/check-in/teams/${registrationId}/members`
  );
  return response.data;
};

export const checkInTeam = async (request: CheckInTeamRequest): Promise<TeamCheckIn> => {
  const response = await axios.post("/api/referee/check-in/confirm", request);
  return response.data;
};

export const disqualifyTeam = async (request: DisqualifyTeamRequest): Promise<TeamCheckIn> => {
  const response = await axios.post("/api/referee/check-in/disqualify", request);
  return response.data;
};
