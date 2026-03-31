// --- Cấu trúc Response chung ---
export interface RestResponse<T> {
    code: number;
    message: string;
    data: T;
}

export interface TeamEligibilityReviewDTO {
    teamId: number;
    teamName: string;
    eligibleMembers: MemberEligibilityDTO[];
    ineligibleMembers: MemberEligibilityDTO[];
    canProceed: boolean;
    warningMessage: string;
    registrationFee: number;
}

export interface MemberEligibilityDTO {
    userId: number;
    name: string;
    avatar?: string;
    role: string; // "LEADER", "OFFICIAL", "RESERVE"
    isEligible: boolean;
    ineligibleReason?: string;
}

// --- Phân trang (Paging) ---
export interface PagedResponse<T> {
    content: T[];
    currentPage: number;
    totalPages: number;
    totalElements: number;
    pageSize: number;
    isLast: boolean;
}

export type TeamMemberRole = 'LEADER' | 'OFFICIAL' | 'RESERVE';
export type Position = 'TOP' | 'JUNGLE' | 'MID' | 'ADC' | 'SUPPORT';

export interface TeamMemberDTO {
    id: number;
    userId: number;
    userName: string;
    userAvatar?: string;
    role: TeamMemberRole;
    position?: Position;
    isEligible?: boolean; // Thêm trường eligibility
    ineligibleReason?: string; // Lý do không hợp lệ
}

export interface RegistrationInfoRestponse {
  registrationId: number | null;
  teamId: number | null;
  leaderId: number | null;
  teamName?: string;
  status?: string;
}

export interface TournamentRegistrationDTO {
  id: number;
  tournamentId: number;
  tournamentTitle: string;
  teamName: string;
  logoUrl?: string;
  teamId: number;
  registrationDate: string;
  status: 'PENDING' | 'RECRUITING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';
  adminNotes?: string;
  registrationFee?: number;
  isRefunded?: boolean;
  rosterCount: number;
}

export interface UpdateRegistrationTeamInfoRequest {
  teamName?: string;
  teamLogoUrl?: string | null;
}

export interface TournamentRosterDTO {
  id: number;
  userId: number;
  userName: string;
  userEmail?: string;
  userAvatar?: string;
  realName: string;
  gameId?: string;
  position: Position;
  role: TeamMemberRole;
}

export interface TeamDetailDTO {
    id: number;
    name: string;
    description?: string;
    logoUrl?: string;
    isRecruiting: boolean;
    positionsNeeded?: string[];
    recruitmentMessage?: string;
    members: TeamMemberDTO[];
    officialCount: number;  // Số thành viên chính thức
    hasLeader: boolean; // Có đội trưởng hay không
    maxMember: number; // Thêm maxMember để tính toán UI
    registrationCloseDate?: string; // ISO datetime string - Thời hạn đóng đăng ký
}

export interface UpdateTeamInfoDTO {
    name?: string;
    logoUrl?: string;
}


// --- Trạng thái Giải đấu (cho PublicTournament) ---
export type UserTournamentStatus = 'NOT_REGISTERED' | 'IN_TEAM' | 'IN_WAITING_LIST';

export interface UserTournamentStatusResponse {
    status: UserTournamentStatus;
    teamId?: number;
    teamName?: string;
}


// --- Danh sách chờ & Lời mời ---
export interface WaitingListPlayer {
    id: number;
    userId: number;
    userName: string;
    userAvatar?: string;
    mainPosition: Position;
    subPosition?: Position;
    description?: string;
    createdDate: string;
}

export interface TournamentInvitation {
    id: number;
    teamName: string;
    teamLogo?: string;
    teamLeaderName: string;
}

// --- Thanh toán (Payment) ---
export interface CreatePaymentResponse {
    payUrl: string;
    orderId: string;
}

export interface UpdateRecruitmentStatusRequest {
    isRecruiting: boolean;
}

export interface TeamInviteDTO {
    id: number;
    email: string;
    teamId: number;
    tournamentId?: number;
}

export interface SentInvitationDTO {
    id: number;
    email: string;
    userName?: string; // Tên user nếu đã đăng ký
    avatarUrl?: string; // Avatar user nếu đã đăng ký
    status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED' | 'EXPIRED';
    createdAt: string;
    expiredAt: string;
    daysUntilExpiration?: number; // Số ngày còn lại trước khi hết hạn
    playerId?: number;
}

export interface InviteMemberRequest {
    email?: string;
    targetUserId?: number;
    tournamentId?: number;
}
export interface InteractionHistoryDTO {
    interactionType: 'SENT_INVITE' | 'RECEIVED_REQUEST';
    playerId: number;
    playerName: string;
    playerAvatar?: string;
    outcome: string; // 'DECLINED', 'CANCELLED', 'EXPIRED', 'REJECTED'
    date: string;
}

// --- Join Request (Yêu cầu tham gia) ---
export interface JoinRequestDTO {
    id: number;
    requesterId: number; // Backend trả về requesterId thay vì playerId
    requesterName: string; // Backend trả về requesterName thay vì playerName
    requesterAvatar?: string; // Backend trả về requesterAvatar thay vì playerAvatar
    teamId?: number;
    tournamentId?: number;
    status?: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'BLOCKED' | 'CANCELLED';
    createdAt: string;
    expiredAt?: string;
    message?: string; // Lời nhắn từ người xin vào
}

export interface RespondToRequestDTO {
    action: 'ACCEPT' | 'REJECT' | 'BLOCK';
}

// --- User Search (Tìm kiếm người dùng) ---
export interface UserSearchDTO {
    id: number;
    name: string;
    email: string;
    avatarUrl?: string;
    rank?: string;
    gameStats?: {
        matchesPlayed: number;
        winRate: number;
    };
}

export interface TeamEligibilityOverviewDTO {
  teamId: number;
  teamName: string;
  teamLogo?: string;
  totalMembers: number;
  eligibleMembers: number;
  ineligibleMembers: number;
  canRegister: boolean;
  members: MemberEligibilityDetailDTO[];
  
  // Tournament history fields
  totalTournamentsJoined?: number;
  lastTournamentName?: string;
  lastTournamentDate?: string;
  registrationCompletionRate?: number; // Tỷ lệ hoàn tất đăng ký (%)
  alreadyRegisteredInSeries?: boolean;
  registeredTournamentName?: string;
  registrationStatus?: string;
  registrationDate?: string;
  cannotRegisterReason?: string;
}

export interface MemberEligibilityDetailDTO {
  userId: number;
  name: string;
  avatar?: string;
  role: string;
  isEligible: boolean;
  ineligibleReason?: string;
}

// --- Team Interfaces for UI ---
export interface TeamMember {
    id: string;
    name: string;
    avatar: string;
    role: "leader" | "official" | "reserve";
    email?: string;
}

export interface Team {
    id: number; // Changed to number to match backend usually, but UI might use string/number
    teamName: string;
    teamLogo?: string;
    role: string; // role của user hiện tại trong team này
    members: TeamMember[];
    teamStatus?: string; // trạng thái team (ready, not-ready, ...)
    memberCount?: number;
    teamShortName?: string;
    createdAt?: string;
}

export interface TeamSuggestion {
    id: number;
    teamName: string;
    teamLogo?: string;
    memberCount: number;
    description?: string;
    actionButton: {
        label: string;
        onClick: () => void;
        variant: "primary" | "secondary" | "outline";
    };
}
