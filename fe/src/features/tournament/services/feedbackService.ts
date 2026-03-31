import axiosInstance from "../../../api/axios";
import { FeedbackStatistics, SubmitFeedbackRequest, TournamentFeedback } from "../../../types/feedback";
import { RestResponse } from "../../../types/registration";

const feedbackService = {
    // Submit feedback for a tournament
    submitFeedback: async (request: SubmitFeedbackRequest): Promise<RestResponse<TournamentFeedback>> => {
        const response = await axiosInstance.post<RestResponse<TournamentFeedback>>(
            "/api/v1/tournament-feedback/submit",
            request
        );
        return response.data;
    },

    // Check if user has submitted feedback
    checkSubmitted: async (tournamentId: number): Promise<boolean> => {
        const response = await axiosInstance.get<RestResponse<boolean>>(
            "/api/v1/tournament-feedback/check-submitted",
            { params: { tournamentId } }
        );
        return response.data.data || false;
    },

    // Get user's feedback for a tournament
    getMyFeedback: async (tournamentId: number): Promise<TournamentFeedback> => {
        const response = await axiosInstance.get<RestResponse<TournamentFeedback>>(
            "/api/v1/tournament-feedback/my-feedback",
            { params: { tournamentId } }
        );
        return response.data.data!;
    },

    // Get all feedbacks for a tournament (Admin)
    getTournamentFeedbacks: async (tournamentId: number): Promise<TournamentFeedback[]> => {
        const response = await axiosInstance.get<RestResponse<TournamentFeedback[]>>(
            `/api/v1/tournament-feedback/tournament/${tournamentId}`
        );
        return response.data.data || [];
    },

    // Get feedback statistics
    getFeedbackStatistics: async (tournamentId: number): Promise<FeedbackStatistics> => {
        const response = await axiosInstance.get<RestResponse<FeedbackStatistics>>(
            `/api/v1/tournament-feedback/statistics/${tournamentId}`
        );
        return response.data.data!;
    },

    // Send feedback invitations (Admin)
    sendFeedbackInvitations: async (tournamentId: number): Promise<void> => {
        await axiosInstance.post<RestResponse<string>>(
            `/api/v1/tournament-feedback/send-invitations/${tournamentId}`
        );
    },

    // Get feedback by token (for email link)
    getFeedbackByToken: async (token: string): Promise<TournamentFeedback> => {
        const response = await axiosInstance.get<RestResponse<TournamentFeedback>>(
            "/api/v1/tournament-feedback/by-token",
            { params: { token } }
        );
        return response.data.data!;
    }
};

export default feedbackService;
