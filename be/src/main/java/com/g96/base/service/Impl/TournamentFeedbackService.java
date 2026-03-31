package com.g96.base.service.Impl;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.FeedbackStatisticsDTO;
import com.g96.base.dto.SubmitFeedbackRequest;
import com.g96.base.dto.TournamentFeedbackDTO;
import com.g96.base.enums.TeamMemberRole;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentFeedback;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRoster;
import com.g96.base.model.User;
import com.g96.base.repository.TournamentFeedbackRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IMailService;
import com.g96.base.service.ITournamentFeedbackService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TournamentFeedbackService implements ITournamentFeedbackService {

    private final TournamentFeedbackRepository feedbackRepository;
    private final TournamentRepository tournamentRepository;
    private final TournamentRosterRepository rosterRepository;
    private final UserRepository userRepository;
    private final IMailService mailService;

    @Value("${app.domain:http://localhost:3000}")
    private String frontendUrl;

    @Override
    @Transactional
    public TournamentFeedbackDTO submitFeedback(SubmitFeedbackRequest request, Long userId) {
        // Validate user
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy người dùng"));

        // Validate tournament
        Tournament tournament = tournamentRepository.findById(request.getTournamentId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy giải đấu"));

        // Check if already ACTUALLY submitted (not just placeholder)
        if (feedbackRepository.hasActuallySubmittedFeedback(userId, request.getTournamentId())) {
            throw new IllegalStateException("Bạn đã gửi phản hồi cho giải đấu này rồi");
        }

        // Find user's registration in this tournament
        List<TournamentRoster> rosters = rosterRepository.findByUserIdAndTournamentId(userId,
                request.getTournamentId());
        if (rosters.isEmpty()) {
            throw new IllegalStateException("Bạn không tham gia giải đấu này");
        }

        TournamentRoster roster = rosters.get(0);
        TournamentRegistration registration = roster.getTournamentRegistration();

        // Check if placeholder exists (created when sending invitation)
        TournamentFeedback feedback = feedbackRepository
                .findByUserIdAndTournamentId(userId, request.getTournamentId())
                .orElse(null);

        if (feedback != null) {
            // Update existing placeholder
            feedback.setTeamName(request.getTeamName());
            feedback.setPlayerName(request.getPlayerName());
            feedback.setOverallRating(request.getOverallRating());
            feedback.setOrganizationRating(request.getOrganizationRating());
            feedback.setSystemRating(request.getSystemRating());
            feedback.setPrizeRating(request.getPrizeRating());
            feedback.setExperienceRating(request.getExperienceRating());
            feedback.setComments(request.getComments());
            feedback.setSubmittedAt(LocalDateTime.now());
        } else {
            // Create new feedback
            feedback = TournamentFeedback.builder()
                    .user(user)
                    .tournament(tournament)
                    .tournamentRegistration(registration)
                    .teamName(request.getTeamName())
                    .playerName(request.getPlayerName())
                    .overallRating(request.getOverallRating())
                    .organizationRating(request.getOrganizationRating())
                    .systemRating(request.getSystemRating())
                    .prizeRating(request.getPrizeRating())
                    .experienceRating(request.getExperienceRating())
                    .comments(request.getComments())
                    .submittedAt(LocalDateTime.now())
                    .isViewed(false)
                    .build();
        }

        feedback = feedbackRepository.save(feedback);

        return convertToDTO(feedback);
    }

    @Override
    public boolean hasUserSubmittedFeedback(Long userId, Long tournamentId) {
        // Only return true if user has actually submitted (not just placeholder with
        // rating=0)
        return feedbackRepository.hasActuallySubmittedFeedback(userId, tournamentId);
    }

    @Override
    public TournamentFeedbackDTO getUserFeedback(Long userId, Long tournamentId) {
        TournamentFeedback feedback = feedbackRepository.findByUserIdAndTournamentId(userId, tournamentId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phản hồi"));

        // Mark as viewed
        if (!feedback.getIsViewed()) {
            feedback.setIsViewed(true);
            feedbackRepository.save(feedback);
        }

        return convertToDTO(feedback);
    }

    @Override
    public List<TournamentFeedbackDTO> getTournamentFeedbacks(Long tournamentId) {
        List<TournamentFeedback> feedbacks = feedbackRepository.findByTournamentId(tournamentId);
        return feedbacks.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    public FeedbackStatisticsDTO getFeedbackStatistics(Long tournamentId) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy giải đấu"));

        // Count total participants (CONFIRMED registrations with rosters)
        Long totalParticipants = rosterRepository.countByTournamentId(tournamentId);

        return FeedbackStatisticsDTO.builder()
                .tournamentId(tournamentId)
                .tournamentTitle(tournament.getTitle())
                .totalFeedbacks(feedbackRepository.countFeedbacksByTournamentId(tournamentId))
                .totalParticipants(totalParticipants)
                .averageOverallRating(feedbackRepository.getAverageOverallRating(tournamentId))
                .averageOrganizationRating(feedbackRepository.getAverageOrganizationRating(tournamentId))
                .averageSystemRating(feedbackRepository.getAverageSystemRating(tournamentId))
                .averagePrizeRating(feedbackRepository.getAveragePrizeRating(tournamentId))
                .averageExperienceRating(feedbackRepository.getAverageExperienceRating(tournamentId))
                .build();
    }

    @Override
    @Transactional
    public void sendFeedbackInvitations(Long tournamentId) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy giải đấu"));

        // Get all participants (rosters) in CONFIRMED registrations
        List<TournamentRoster> allRosters = rosterRepository.findByTournamentId(tournamentId);

        if (allRosters.isEmpty()) {
            throw new IllegalStateException("Không có người chơi nào tham gia giải đấu này");
        }

        // Filter to only get team leaders
        List<TournamentRoster> leaders = allRosters.stream()
                .filter(roster -> TeamMemberRole.LEADER.equals(roster.getRole()))
                .collect(Collectors.toList());

        if (leaders.isEmpty()) {
            throw new IllegalStateException("Không tìm thấy đội trưởng nào");
        }

        String tournamentEndDate = tournament.getEndDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));

        // Send email to each team leader
        for (TournamentRoster roster : leaders) {
            User user = roster.getUser();

            // Check if user already submitted feedback
            if (feedbackRepository.existsByUserIdAndTournamentId(user.getId(), tournamentId)) {
                System.out.println("User " + user.getEmail() + " already submitted feedback, skipping");
                continue;
            }

            // Generate unique token for this user-tournament combination
            String token = generateFeedbackToken(user.getId(), tournamentId);

            // Create or update feedback record with token
            TournamentFeedback existingFeedback = feedbackRepository
                    .findByUserIdAndTournamentId(user.getId(), tournamentId)
                    .orElse(null);

            if (existingFeedback == null) {
                // Create placeholder feedback with token
                TournamentFeedback placeholderFeedback = TournamentFeedback.builder()
                        .user(user)
                        .tournament(tournament)
                        .tournamentRegistration(roster.getTournamentRegistration())
                        .teamName(roster.getTournamentRegistration().getTeamName())
                        .playerName(user.getName())
                        .feedbackToken(hashToken(token))
                        .overallRating(0)
                        .organizationRating(0)
                        .systemRating(0)
                        .prizeRating(0)
                        .experienceRating(0)
                        .submittedAt(LocalDateTime.now())
                        .isViewed(false)
                        .build();

                feedbackRepository.save(placeholderFeedback);
            }

            // Create feedback link with token
            String feedbackLink = frontendUrl + "/tournaments/" + tournamentId + "/feedback?token=" + token;

            // Prepare email content
            Map<String, Object> variables = Map.of(
                    "playerName", user.getName() != null ? user.getName() : user.getUsername(),
                    "tournamentTitle", tournament.getTitle(),
                    "teamName", roster.getTournamentRegistration().getTeamName(),
                    "tournamentEndDate", tournamentEndDate,
                    "feedbackLink", feedbackLink);

            String subject = "[Khảo sát] Đánh giá giải đấu " + tournament.getTitle();

            // Send email
            mailService.sendTemplateEmail(
                    new String[] { user.getEmail() },
                    subject,
                    "email/feedback-invitation",
                    variables,
                    null);

            System.out.println("Feedback invitation sent to: " + user.getEmail());
        }
    }

    @Override
    public TournamentFeedbackDTO getFeedbackByToken(String token) {
        String hashedToken = hashToken(token);
        TournamentFeedback feedback = feedbackRepository.findByFeedbackToken(hashedToken)
                .orElseThrow(() -> new NotFoundException("Liên kết không hợp lệ hoặc đã hết hạn"));

        return convertToDTO(feedback);
    }

    // Helper methods
    private String generateFeedbackToken(Long userId, Long tournamentId) {
        String raw = userId + "-" + tournamentId + "-" + UUID.randomUUID().toString();
        return Base64.getUrlEncoder().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (Exception e) {
            throw new RuntimeException("Failed to hash token", e);
        }
    }

    private TournamentFeedbackDTO convertToDTO(TournamentFeedback feedback) {
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

        return TournamentFeedbackDTO.builder()
                .id(feedback.getId())
                .userId(feedback.getUser().getId())
                .tournamentId(feedback.getTournament().getId())
                .registrationId(feedback.getTournamentRegistration().getId())
                .teamName(feedback.getTeamName())
                .playerName(feedback.getPlayerName())
                .overallRating(feedback.getOverallRating())
                .organizationRating(feedback.getOrganizationRating())
                .systemRating(feedback.getSystemRating())
                .prizeRating(feedback.getPrizeRating())
                .experienceRating(feedback.getExperienceRating())
                .comments(feedback.getComments())
                .submittedAt(feedback.getSubmittedAt().format(formatter))
                .isViewed(feedback.getIsViewed())
                .build();
    }
}
