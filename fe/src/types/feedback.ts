export interface TournamentFeedback {
    id: number;
    userId: number;
    tournamentId: number;
    registrationId: number;
    teamName: string;
    playerName: string;
    overallRating: number;
    organizationRating: number;
    systemRating: number;
    prizeRating: number;
    experienceRating: number;
    comments?: string;
    submittedAt: string;
    isViewed: boolean;
}

export interface SubmitFeedbackRequest {
    tournamentId: number;
    teamName: string;
    playerName: string;
    overallRating: number;
    organizationRating: number;
    systemRating: number;
    prizeRating: number;
    experienceRating: number;
    comments?: string;
    feedbackToken?: string;
}

export interface FeedbackStatistics {
    tournamentId: number;
    tournamentTitle: string;
    totalFeedbacks: number;
    totalParticipants: number;
    averageOverallRating: number;
    averageOrganizationRating: number;
    averageSystemRating: number;
    averagePrizeRating: number;
    averageExperienceRating: number;
}
