package com.g96.base.service;

import java.util.List;

import com.g96.base.dto.FeedbackStatisticsDTO;
import com.g96.base.dto.SubmitFeedbackRequest;
import com.g96.base.dto.TournamentFeedbackDTO;

public interface ITournamentFeedbackService {
    
    // Submit feedback for a tournament
    TournamentFeedbackDTO submitFeedback(SubmitFeedbackRequest request, Long userId);
    
    // Check if user has already submitted feedback
    boolean hasUserSubmittedFeedback(Long userId, Long tournamentId);
    
    // Get user's feedback for a tournament
    TournamentFeedbackDTO getUserFeedback(Long userId, Long tournamentId);
    
    // Get all feedbacks for a tournament (Admin)
    List<TournamentFeedbackDTO> getTournamentFeedbacks(Long tournamentId);
    
    // Get feedback statistics for a tournament
    FeedbackStatisticsDTO getFeedbackStatistics(Long tournamentId);
    
    // Send feedback invitation emails to all participants
    void sendFeedbackInvitations(Long tournamentId);
    
    // Get feedback by token (for email link access)
    TournamentFeedbackDTO getFeedbackByToken(String token);
}
