export interface InvitationUpdate {
  userId: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | null;
}

export interface EligibilityUpdate {
  userId: number;
  isEligible: boolean;
  ineligibleReason?: string;
}

export interface TeamDetailsUpdate {
  id?: number;
  name?: string;
  logoUrl?: string;
  isRecruiting?: boolean;
  members?: Array<{
    id?: number;
    userId?: number;
    userName?: string;
    name?: string;
    userAvatar?: string;
    role?: 'LEADER' | 'OFFICIAL' | 'RESERVE' | string;
  }>;
}
