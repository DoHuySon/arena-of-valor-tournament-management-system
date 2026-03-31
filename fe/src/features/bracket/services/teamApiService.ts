import axios from '../../../api/axios';

export interface TeamRosterMember {
    rosterId: number;
    userId: number;
    realName: string;
    inGameName: string;
    gameId: string;
    position: string;
    role: string;
    userAvatar?: string | null;
    isBanned: boolean;
    banStatus?: string;
    banReason?: string;
    banStartDate?: string;
    banEndDate?: string;
    banDuration?: string;
    identityCard?: string;
    identityCardIssueDate?: string;
    identityCardIssuePlace?: string;
    identityCardFrontImage?: string | null;
    identityCardBackImage?: string | null;
    studentCardImage?: string | null;
    email?: string;
    phoneNumber?: string | null;
    dateOfBirth?: string | null;
    gender?: string | null;
}

/**
 * Lấy danh sách thành viên của team theo registrationId
 * Dùng chung API với Referee
 */
export const getTeamMembers = async (
    registrationId: number
): Promise<TeamRosterMember[]> => {
    const response = await axios.get(
        `/api/referee/check-in/teams/${registrationId}/members`
    );
    return response.data;
};

/**
 * Lấy roster của team theo teamId
 * API alternative nếu cần
 */
export const getTeamRoster = async (
    teamId: number
): Promise<TeamRosterMember[]> => {
    const response = await axios.get(`/api/referee/teams/${teamId}/roster`);
    return response.data;
};
