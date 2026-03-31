export interface User {
    id: number;
    name: string;
    email: string;
    phoneNumber: string | null;
    avatarUrl: string | null;
    dateOfBirth: string | null;
    gender: string | null;
    identityCard: string | null;
    identityCardIssueDate: string | null;
    identityCardIssuePlace: string | null;
    identityCardFrontImage: string | null;
    identityCardBackImage: string | null;
    studentCardImage: string | null;
    role: string;
    tournaments: null;
    tournamentCount: number;
    tournamentParticipatedCount: number;
    enabled: boolean;
    accountNonLocked: boolean;
}

export type UserTableItem = Pick<User, 'id' | 'name' | 'email' | 'avatarUrl' | 'role' | 'accountNonLocked' | 'tournamentCount'>;

export interface UserFromAPI {
    id: number;
    name: string;
    email: string;
    phoneNumber: string | null;
    avatarUrl: string | null;
    role: string;
    enabled: boolean;
    accountNonLocked: boolean;
    tournamentCount: number;
    tournamentsParticipated: number;
}