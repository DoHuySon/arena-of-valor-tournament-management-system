import { JoinRequest, RecruitingTeam, TeamMember, UserProfile } from '../types/teamFinder.types';

// Mock user profile
export const mockUserProfile: UserProfile = {
    userId: 123,
    isSeekingTeam: true,
    avatar: 'https://placehold.co/40x40/4F46E5/ffffff?text=U',
    mainPosition: 'MID',
    subPosition: 'BOT',
    description: 'Tôi thích chơi pháp sư và xạ thủ, ưu tiên teamwork.'
};

// Mock team members
const createMockMembers = (count: number): TeamMember[] => {
    return Array.from({ length: count }, (_, i) => ({
        id: i + 1,
        name: `Player ${i + 1}`,
        avatar: `https://placehold.co/40x40/4F46E5/ffffff?text=P${i + 1}`,
        isCaptain: i === 0
    }));
};

// Mock recruiting teams
export const mockTeams: RecruitingTeam[] = [
    {
        id: 101,
        name: "Phoenix Rising",
        logoUrl: "https://placehold.co/40x40/000000/ffffff?text=PR",
        members: 4,
        totalSlots: 5,
        description: "Đội tuyển chuyên nghiệp với kinh nghiệm thi đấu nhiều năm.",
        captain: createMockMembers(1)[0]
    },
    {
        id: 102,
        name: "Storm Breakers",
        logoUrl: "https://placehold.co/40x40/4F46E5/ffffff?text=SB",
        members: 3,
        totalSlots: 5,
        description: "Team mới thành lập, cần thêm 2 thành viên để hoàn thiện đội hình.",
        captain: createMockMembers(1)[0]
    },
    {
        id: 103,
        name: "Dragon Slayers",
        logoUrl: "https://placehold.co/40x40/10B981/ffffff?text=DS",
        members: 5,
        totalSlots: 5,
        description: "Đội đã đủ thành viên chính, không còn tuyển thêm.",
        captain: createMockMembers(1)[0]
    },
    {
        id: 104,
        name: "Shadow Wolves",
        logoUrl: "https://placehold.co/40x40/F59E0B/ffffff?text=SW",
        members: 4,
        totalSlots: 5,
        description: "Đội có kinh nghiệm, đang tìm thêm 1 thành viên để hoàn thiện.",
        captain: createMockMembers(1)[0]
    },
    {
        id: 105,
        name: "Cosmic Raiders",
        logoUrl: "https://placehold.co/40x40/EF4444/ffffff?text=CR",
        members: 2,
        totalSlots: 5,
        description: "Team mới, cần thêm nhiều thành viên để bắt đầu thi đấu.",
        captain: createMockMembers(1)[0]
    },
    {
        id: 106,
        name: "Elite Squad",
        logoUrl: "https://placehold.co/40x40/8B5CF6/ffffff?text=ES",
        members: 1,
        totalSlots: 5,
        description: "Team mới lập, đang tìm kiếm những thành viên đầu tiên.",
        captain: createMockMembers(1)[0]
    }
];

export const mockRequestsSent: JoinRequest[] = [
    {
        id: 1,
        teamId: 101,
        teamName: 'Team Alpha',
        teamLogoUrl: '/images/teams/alpha.png',
        userId: 123,
        status: 'PENDING',
        createdAt: '2024-12-15T10:30:00Z',
        expiredAt: undefined,
        respondedAt: undefined,
        rejectionReason: undefined
    },
    {
        id: 2,
        teamId: 102,
        teamName: 'Team Beta',
        teamLogoUrl: '/images/teams/beta.png',
        userId: 123,
        status: 'DECLINED',
        createdAt: '2024-12-14T15:20:00Z',
        expiredAt: undefined,
        respondedAt: '2024-12-14T18:45:00Z',
        rejectionReason: 'Đội đã tìm được thành viên phù hợp.'
    },
    {
        id: 3,
        teamId: 104,
        teamName: 'Team Delta',
        teamLogoUrl: '/images/teams/delta.png',
        userId: 123,
        status: 'EXPIRED',
        createdAt: '2024-12-10T09:15:00Z',
        expiredAt: '2024-12-12T09:15:00Z',
        respondedAt: undefined,
        rejectionReason: undefined
    }
];


// Member filter options for dropdowns
export const MEMBER_FILTER_OPTIONS: Array<{ value: string, label: string }> = [
    { value: 'ALL', label: 'Tất cả đội' },
    { value: 'FULL', label: 'Đội đủ thành viên (6-7/7)' },
    { value: 'READY', label: 'Sẵn sàng tham gia (5/7)' },
    { value: 'NEARLY_READY', label: 'Gần đủ (3-4/7)' },
    { value: 'NEED_MORE', label: 'Cần nhiều thành viên (1-2/7)' }
];

// Service functions (mock API calls)
export const teamFinderService = {
    getUserProfile: async (_userId: number): Promise<UserProfile> => {
        await new Promise(resolve => setTimeout(resolve, 500));
        return mockUserProfile;
    },

    updateSeekingStatus: async (_userId: number, isSeekingTeam: boolean): Promise<UserProfile> => {
        await new Promise(resolve => setTimeout(resolve, 300));
        return { ...mockUserProfile, isSeekingTeam };
    },

    updateUserProfile: async (_userId: number, profile: Partial<UserProfile>): Promise<UserProfile> => {
        await new Promise(resolve => setTimeout(resolve, 800));
        return { ...mockUserProfile, ...profile };
    },

    getRecruitingTeamsMock: async (_tournamentId: number): Promise<RecruitingTeam[]> => {
        await new Promise(resolve => setTimeout(resolve, 1000));
        return mockTeams;
    },

    getUserRequests: async (_userId: number): Promise<JoinRequest[]> => {
        await new Promise(resolve => setTimeout(resolve, 500));
        return mockRequestsSent;
    },

    sendJoinRequest: async (userId: number, teamId: number): Promise<void> => {
        await new Promise(resolve => setTimeout(resolve, 1000));
        console.log(`Sent join request from ${userId} to team ${teamId}`);
    },

    acceptInvite: async (inviteId: number): Promise<void> => {
        await new Promise(resolve => setTimeout(resolve, 800));
        console.log(`Accepted invite ${inviteId}`);
    },

    rejectInvite: async (inviteId: number): Promise<void> => {
        await new Promise(resolve => setTimeout(resolve, 800));
        console.log(`Rejected invite ${inviteId}`);
    },

    cancelRequest: async (requestId: number): Promise<void> => {
        await new Promise(resolve => setTimeout(resolve, 600));
        console.log(`Cancelled request ${requestId}`);
    }
};
