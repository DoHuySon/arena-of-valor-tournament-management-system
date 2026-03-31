export type PositionKey = "TOP" | "JUNGLE" | "MID" | "BOT" | "SUPPORT" | "ALL";
export interface UserProfile {
    userId: number;
    isSeekingTeam: boolean;
    avatar?: string; // Optional avatar URL
    mainPosition?: PositionKey | null;
    subPosition?: PositionKey | null;
    description?: string;
}

export interface TeamMember {
    id: number;
    name: string;
    avatar?: string;
    isCaptain: boolean;
}

export interface RecruitingTeam {
    id: number;
    name: string;
    logoUrl: string;
    members: number;
    totalSlots: number;
    description: string;
    positionsNeeded?: string[]; // các vị trí đang tuyển: TOP, JUNGLE, MID, ADC, SUPPORT
    captain: TeamMember;
    hasRequestSent?: boolean; // User đã gửi request chưa
    requestStatus?: string; // PENDING, ACCEPTED, DECLINED, EXPIRED, BLOCKED
}

export interface JoinRequest {
    id: number;
    teamId: number;
    teamName: string;
    teamLogoUrl?: string;
    userId: number;
    status: RequestStatus;
    createdAt: string; // Lần đầu tiên tạo request
    updatedAt?: string; // Lần gửi lại gần nhất
    expiredAt?: string; // Thời gian hết hạn
    respondedAt?: string;
    rejectionReason?: string;
}

export interface TeamInvite {
    id: number;
    teamId: number;
    teamName: string;
    teamLogoUrl?: string;
    tournamentId: number;
    tournamentName: string;
    status: InviteStatus;
    message?: string;
    createdAt: string;
    expiredAt?: string;
    respondedAt?: string;
    invitedBy?: {
        id: number;
        name: string;
        avatar?: string;
        isCaptain: boolean;
    };
}

export type InviteStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'BLOCKED' | 'CANCELLED';

export interface TeamFinderModalProps {
    isOpen: boolean;
    onClose: () => void;
    userId: number;
    tournamentId: number;
    tournamentName: string;
    initialProfile: UserProfile;
}

export type RequestStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'BLOCKED' | 'CANCELLED' | 'ALREADY_MEMBER';
export type TabType = 'search' | 'edit';
