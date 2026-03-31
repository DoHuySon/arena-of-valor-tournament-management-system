package com.g96.base.service.Impl;

import com.g96.base.dto.BanDTO;
import com.g96.base.dto.report.CreateReportRequest;
import com.g96.base.dto.report.ReportDTO;
import com.g96.base.dto.report.ReviewReportRequest;
import com.g96.base.enums.AuditAction;
import com.g96.base.model.*;
import com.g96.base.repository.*;
import com.g96.base.service.IMatchWebSocketService;
import com.g96.base.service.IMatchAuditLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final TournamentRefereeRepository tournamentRefereeRepository;
    private final TournamentRegistrationRepository tournamentRegistrationRepository;
    private final TournamentRosterRepository tournamentRosterRepository;
    private final MatchRepository matchRepository;
    private final BanRepository banRepository;
    private final TournamentRepository tournamentRepository;
    private final CloudinaryService cloudinaryService;
    private final IMatchWebSocketService matchWebSocketService;
    private final IMatchAuditLogService auditLogService;
    private final com.g96.base.service.INotificationService notificationService;
    private final com.g96.base.service.IMailService mailService;

    @Transactional
    public ReportDTO createReport(CreateReportRequest request, Long refereeId, MultipartFile evidenceFile) {
        // Find referee user
        User referee = userRepository.findById(refereeId)
                .orElseThrow(() -> new RuntimeException("Trọng tài không tồn tại"));

        // Find reported user
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new RuntimeException("Người chơi không tồn tại"));

        // Find tournament registration
        TournamentRegistration registration = tournamentRegistrationRepository.findById(request.getTournamentRegistrationId())
                .orElseThrow(() -> new RuntimeException("Đăng ký giải đấu không tồn tại"));

        // Find match (optional for CHECK_IN reports)
        Match match = null;
        if (request.getMatchId() != null && request.getMatchId() > 0) {
            match = matchRepository.findByIdWithDetails(request.getMatchId())
                    .orElseThrow(() -> new RuntimeException("Trận đấu không tồn tại"));
        }

        // Upload evidence if provided
        String evidenceUrl = null;
        if (evidenceFile != null && !evidenceFile.isEmpty()) {
            try {
                evidenceUrl = cloudinaryService.uploadImage(evidenceFile).join();
            } catch (Exception e) {
                throw new RuntimeException("Không thể tải lên bằng chứng: " + e.getMessage());
            }
        }

        // Create report
        Report report = new Report();
        report.setUser(user);
        report.setReferee(referee);
        report.setTournamentRegistration(registration);
        report.setMatch(match);
        report.setType(Report.ReportType.valueOf(request.getType()));
        report.setReason(request.getReason());
        report.setEvidenceUrl(evidenceUrl);
        report.setCreatedDate(LocalDateTime.now());
        report.setStatus(Report.ReportStatus.PENDING);

        Report savedReport = reportRepository.save(report);

        // Nếu là report IN_MATCH và có matchId, broadcast warning
        if (savedReport.getType() == Report.ReportType.IN_MATCH 
                && savedReport.getMatch() != null
                && savedReport.getStatus() == Report.ReportStatus.PENDING) {
            
            Match matchWithDetails = savedReport.getMatch();
            
            // Lấy tournamentId từ match
            Long tournamentId = null;
            if (matchWithDetails.getBracketRound() != null 
                    && matchWithDetails.getBracketRound().getBracket() != null
                    && matchWithDetails.getBracketRound().getBracket().getTournament() != null) {
                tournamentId = matchWithDetails.getBracketRound().getBracket().getTournament().getId();
            }
            
            if (tournamentId != null) {
                // Lấy report mới nhất PENDING của match này
                List<Report> latestPendingReports = reportRepository
                        .findLatestPendingInMatchReportByMatchId(matchWithDetails.getId());
                
                if (!latestPendingReports.isEmpty()) {
                    // Lấy report mới nhất (đầu tiên trong list đã được sort DESC)
                    Report latestReport = latestPendingReports.get(0);
                    String errorMessage = "Report: " + latestReport.getReason();
                    
                    // Broadcast match update với error message
                    matchWebSocketService.broadcastMatchUpdate(
                            tournamentId, 
                            matchWithDetails, 
                            Collections.emptyList(), // warnings
                            Collections.singletonList(errorMessage) // errors
                    );
                }
            }
        }

        // Create audit log for report creation
        if (savedReport.getMatch() != null) {
            try {
                String description = String.format("Báo cáo người chơi %s: %s", 
                        user.getName(), request.getReason());
                auditLogService.createLog(savedReport.getMatch().getId(), refereeId, AuditAction.REPORT_ISSUE, 
                        description, request.getReason(), savedReport.getId());
            } catch (Exception e) {
                System.err.println("Failed to create audit log for report: " + e.getMessage());
            }
        }

        return convertToDTO(savedReport);
    }

    @Transactional
    public List<ReportDTO> createTeamReport(Long registrationId, Long matchId, String type, String reason, Long refereeId, MultipartFile evidenceFile) {
        // Find referee user
        User referee = userRepository.findById(refereeId)
                .orElseThrow(() -> new RuntimeException("Trọng tài không tồn tại"));

        // Find match
        Match match = matchRepository.findByIdWithDetails(matchId)
                .orElseThrow(() -> new RuntimeException("Trận đấu không tồn tại"));

        // Find tournament registration
        TournamentRegistration registration = tournamentRegistrationRepository.findById(registrationId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đăng ký giải đấu (registrationId=" + registrationId + ")"));

        // Get roster from tournament_rosters table
        List<TournamentRoster> rosterList = tournamentRosterRepository.findByTournamentRegistrationId(registrationId);
        
        if (rosterList == null || rosterList.isEmpty()) {
            throw new RuntimeException("Không tìm thấy thành viên của đội trong roster (registrationId=" + registrationId + ")");
        }

        // Upload evidence once (shared for all reports)
        String evidenceUrl = null;
        if (evidenceFile != null && !evidenceFile.isEmpty()) {
            try {
                evidenceUrl = cloudinaryService.uploadImage(evidenceFile).join();
            } catch (Exception e) {
                throw new RuntimeException("Không thể tải lên bằng chứng: " + e.getMessage());
            }
        }

        // Generate unique group ID for this team report
        String teamReportGroupId = UUID.randomUUID().toString();
        int teamReportCount = rosterList.size();

        List<Report> savedReports = new ArrayList<>();

        // Create ONE report for the entire team (not one per member)
        // The report will be linked to the team registration, not individual users
        Report report = new Report();
        report.setUser(null); // Team report - no specific user
        report.setReferee(referee);
        report.setTournamentRegistration(registration);
        report.setMatch(match);
        report.setType(Report.ReportType.valueOf(type));
        report.setReason(reason);
        report.setEvidenceUrl(evidenceUrl);
        report.setCreatedDate(LocalDateTime.now());
        report.setStatus(Report.ReportStatus.PENDING);
        
        // Set team report fields
        report.setIsTeamReport(true);
        report.setTeamReportCount(teamReportCount);
        report.setTeamReportGroupId(teamReportGroupId);
        report.setIsRead(false);

        Report savedReport = reportRepository.save(report);
        savedReports.add(savedReport);

        // Broadcast warning for team report
        if (!savedReports.isEmpty()) {
            Long tournamentId = match.getBracketRound().getBracket().getTournament().getId();
            String errorMessage = String.format(
                "⚠️ BÁO CÁO CẢ ĐỘI: Đội %s (%d thành viên) đã bị báo cáo vi phạm trong trận đấu bởi trọng tài %s",
                registration.getTeamName(),
                teamReportCount,
                referee.getName()
            );
            
            matchWebSocketService.broadcastMatchUpdate(
                    tournamentId,
                    match,
                    Collections.emptyList(),
                    Collections.singletonList(errorMessage)
            );
            
            // Create audit log for team report
            try {
                String description = String.format("Báo cáo cả đội %s (%d thành viên): %s", 
                        registration.getTeamName(), teamReportCount, reason);
                auditLogService.createLog(match.getId(), refereeId, AuditAction.REPORT_ISSUE, 
                        description, reason, savedReports.get(0).getId());
            } catch (Exception e) {
                System.err.println("Failed to create audit log for team report: " + e.getMessage());
            }
        }

        return savedReports.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ReportDTO> getPendingReportsForTournamentLeader(Long tournamentLeaderId) {
        Pageable pageable = PageRequest.of(0, 100); // Get first 100 records
        Page<Report> reports = reportRepository.findPendingReportsByTournamentLeader(tournamentLeaderId, pageable);
        return reports.getContent().stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ReportDTO> getReviewedReportsForTournamentLeader(Long tournamentLeaderId) {
        Pageable pageable = PageRequest.of(0, 100);
        Page<Report> reports = reportRepository.findReviewedReportsByTournamentLeader(tournamentLeaderId, pageable);
        return reports.getContent().stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Long countPendingReportsForTournamentLeader(Long tournamentLeaderId) {
        return reportRepository.countPendingByTournamentLeader(tournamentLeaderId);
    }

    @Transactional
    public ReportDTO approveReportByTournamentLeader(Long reportId, Long tournamentLeaderId, ReviewReportRequest request) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new RuntimeException("Báo cáo không tồn tại"));

        // Verify this TL owns the tournament
        verifyTournamentOwnership(report, tournamentLeaderId);

        if (report.getStatus() != Report.ReportStatus.PENDING) {
            throw new RuntimeException("Báo cáo đã được xem xét");
        }

        User tournamentLeader = userRepository.findById(tournamentLeaderId)
                .orElseThrow(() -> new RuntimeException("Tournament Leader không tồn tại"));

        // Update report
        report.setStatus(Report.ReportStatus.TOURNAMENT_LEADER_APPROVED);
        report.setTournamentLeaderReviewed(true);
        report.setTournamentLeaderReviewedDate(LocalDateTime.now());
        report.setTournamentLeaderReviewedBy(tournamentLeader);
        report.setTournamentLeaderComment(request.getComment());

        // Create ban(s) with TOURNAMENT_LEADER scope
        Tournament tournament = report.getTournamentRegistration().getTournament();
        
        // Check if this is a team report (user is null)
        if (report.getIsTeamReport() != null && report.getIsTeamReport() && report.getUser() == null) {
            // Team report - ban all team members
            List<TournamentRoster> teamMembers = tournamentRosterRepository
                    .findByTournamentRegistrationId(report.getTournamentRegistration().getId());
            
            for (TournamentRoster member : teamMembers) {
                Ban ban = new Ban();
                ban.setUser(member.getUser());
                ban.setReferee(report.getReferee());
                ban.setReport(report);
                ban.setTournament(tournament);
                ban.setScope(Ban.BanScope.TOURNAMENT_LEADER);
                ban.setStatus(Ban.BanStatus.ACTIVE);
                ban.setCreatedDate(LocalDateTime.now());
                ban.setCreatedBy(tournamentLeader);
                
                // Set expiry based on ban duration
                if (request.getBanDurationDays() != null) {
                    ban.setExpireDate(LocalDateTime.now().plusDays(request.getBanDurationDays()));
                    ban.setBanDurationText(request.getBanDurationDays() + " ngày");
                } else {
                    ban.setExpireDate(null); // Permanent ban
                    ban.setBanDurationText("Vĩnh viễn");
                }
                
                banRepository.save(ban);
            }
        } else {
            // Individual report - ban single user
            if (report.getUser() == null) {
                throw new RuntimeException("Báo cáo không hợp lệ: thiếu thông tin người chơi");
            }
            
            Ban ban = new Ban();
            ban.setUser(report.getUser());
            ban.setReferee(report.getReferee());
            ban.setReport(report);
            ban.setTournament(tournament);
            ban.setScope(Ban.BanScope.TOURNAMENT_LEADER);
            ban.setStatus(Ban.BanStatus.ACTIVE);
            ban.setCreatedDate(LocalDateTime.now());
            ban.setCreatedBy(tournamentLeader);
            
            // Set expiry based on ban duration
            if (request.getBanDurationDays() != null) {
                ban.setExpireDate(LocalDateTime.now().plusDays(request.getBanDurationDays()));
                ban.setBanDurationText(request.getBanDurationDays() + " ngày");
            } else {
                ban.setExpireDate(null); // Permanent ban
                ban.setBanDurationText("Vĩnh viễn");
            }

            Ban savedBan = banRepository.save(ban);
            report.setBan(savedBan);
        }

        Report savedReport = reportRepository.save(report);

        return convertToDTO(savedReport);
    }

    @Transactional
    public ReportDTO rejectReportByTournamentLeader(Long reportId, Long tournamentLeaderId, ReviewReportRequest request) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new RuntimeException("Báo cáo không tồn tại"));

        // Verify this TL owns the tournament
        verifyTournamentOwnership(report, tournamentLeaderId);

        if (report.getStatus() != Report.ReportStatus.PENDING) {
            throw new RuntimeException("Báo cáo đã được xem xét");
        }

        User tournamentLeader = userRepository.findById(tournamentLeaderId)
                .orElseThrow(() -> new RuntimeException("Tournament Leader không tồn tại"));

        // Update report
        report.setStatus(Report.ReportStatus.TOURNAMENT_LEADER_REJECTED);
        report.setTournamentLeaderReviewed(true);
        report.setTournamentLeaderReviewedDate(LocalDateTime.now());
        report.setTournamentLeaderReviewedBy(tournamentLeader);
        report.setTournamentLeaderComment(request.getComment());

        Report savedReport = reportRepository.save(report);

        return convertToDTO(savedReport);
    }

    private void verifyTournamentOwnership(Report report, Long tournamentLeaderId) {
        Tournament tournament = report.getTournamentRegistration().getTournament();
        if (tournament.getCreatedBy().getId() != tournamentLeaderId) {
            throw new RuntimeException("Bạn không có quyền xem xét báo cáo này");
        }
    }

    private ReportDTO convertToDTO(Report report) {
        Tournament tournament = report.getTournamentRegistration().getTournament();
        
        // Handle team report (user is null)
        Long userId = null;
        String userName = null;
        List<String> teamMemberNames = null;
        
        if (report.getUser() != null) {
            userId = report.getUser().getId();
            userName = report.getUser().getName();
        } else if (report.getIsTeamReport() != null && report.getIsTeamReport()) {
            // Team report - get all member names
            List<TournamentRoster> teamMembers = tournamentRosterRepository
                    .findByTournamentRegistrationId(report.getTournamentRegistration().getId());
            
            if (!teamMembers.isEmpty()) {
                teamMemberNames = teamMembers.stream()
                        .map(member -> member.getUser().getName())
                        .collect(Collectors.toList());
                userName = "Cả đội " + report.getTournamentRegistration().getTeamName() + 
                          " (" + teamMembers.size() + " thành viên)";
            } else {
                userName = "Cả đội " + report.getTournamentRegistration().getTeamName() + 
                          " (" + report.getTeamReportCount() + " thành viên)";
            }
        }

        ReportDTO dto = ReportDTO.builder()
                .id(report.getId())
                .userId(userId)
                .userName(userName)
                .refereeId(report.getReferee().getId())
                .refereeName(report.getReferee().getName())
                .tournamentRegistrationId(report.getTournamentRegistration().getId())
                .teamName(report.getTournamentRegistration().getTeamName())
                .matchId(report.getMatch() != null ? report.getMatch().getId() : null)
                .matchInfo(report.getMatch() != null ? "Match #" + report.getMatch().getId() : "Check-in")
                .tournamentId(tournament.getId())
                .tournamentTitle(tournament.getTitle())
                .type(report.getType().name())
                .reason(report.getReason())
                .evidenceUrl(report.getEvidenceUrl())
                .createdDate(report.getCreatedDate() != null ? report.getCreatedDate().toString() : null)
                .status(report.getStatus().name())
                .tournamentLeaderReviewed(report.getTournamentLeaderReviewed())
                .tournamentLeaderReviewedDate(report.getTournamentLeaderReviewedDate() != null ? report.getTournamentLeaderReviewedDate().toString() : null)
                .tournamentLeaderComment(report.getTournamentLeaderComment())
                .isTeamReport(report.getIsTeamReport())
                .teamReportCount(report.getTeamReportCount())
                .teamReportGroupId(report.getTeamReportGroupId())
                .teamMemberNames(teamMemberNames)
                .build();

        if (report.getTournamentLeaderReviewedBy() != null) {
            dto.setTournamentLeaderReviewedByName(report.getTournamentLeaderReviewedBy().getName());
        }

        if (report.getBan() != null) {
            dto.setBanId(report.getBan().getId());
            dto.setBanScope(report.getBan().getScope().name());
            if (report.getBan().getExpireDate() != null) {
                dto.setBanExpireDate(report.getBan().getExpireDate().toString());
            }
        }

        // Add team report fields
        dto.setIsTeamReport(report.getIsTeamReport());
        dto.setTeamReportCount(report.getTeamReportCount());
        dto.setTeamReportGroupId(report.getTeamReportGroupId());

        return dto;
    }

    @Transactional(readOnly = true)
    public List<BanDTO> getBannedPlayersByTournamentLeader(Long tournamentLeaderId) {
        List<Ban> bans = banRepository.findBansByTournamentLeader(tournamentLeaderId);
        return bans.stream()
                .map(this::convertBanToDTO)
                .collect(Collectors.toList());
    }

    private BanDTO convertBanToDTO(Ban ban) {
        BanDTO dto = new BanDTO();
        dto.setId(ban.getId());
        dto.setUserId(ban.getUser().getId());
        dto.setUserName(ban.getUser().getUsername());
        dto.setRefereeId(ban.getReferee().getId());
        dto.setRefereeName(ban.getReferee().getUsername());
        
        // Report and Tournament can be null for manual bans
        dto.setReportId(ban.getReport() != null ? ban.getReport().getId() : null);
        dto.setTournamentId(ban.getTournament() != null ? ban.getTournament().getId() : null);
        dto.setTournamentName(ban.getTournament() != null ? ban.getTournament().getTitle() : null);
        
        dto.setScope(ban.getScope().name());
        dto.setStatus(ban.getStatus().name());
        dto.setExpireDate(ban.getExpireDate());
        dto.setBanDurationText(ban.getBanDurationText());
        dto.setCreatedDate(ban.getCreatedDate());
        dto.setCreatedBy(ban.getCreatedBy().getUsername());
        
        return dto;
    }

    @Transactional
    public ReportDTO toggleReportReadStatus(Long reportId, Long tournamentLeaderId, Boolean isRead) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new RuntimeException("Báo cáo không tồn tại"));

        // Verify this TL owns the tournament
        verifyTournamentOwnership(report, tournamentLeaderId);

        // Toggle isRead status (nếu isRead null thì toggle, nếu có giá trị thì set)
        if (isRead != null) {
            report.setIsRead(isRead);
        } else {
            // Toggle: nếu null hoặc false thì set true, nếu true thì set false
            report.setIsRead(report.getIsRead() == null || !report.getIsRead());
        }
        
        reportRepository.save(report);
        return convertToDTO(report);
    }

    @Transactional
    public void revokeBan(Long banId, Long tournamentLeaderId) {
        Ban ban = banRepository.findById(banId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy ban"));

        if (ban.getStatus() != Ban.BanStatus.ACTIVE) {
            throw new RuntimeException("Chỉ có thể hủy cấm đang hoạt động");
        }

        ban.setStatus(Ban.BanStatus.REVOKED);
        banRepository.save(ban);
    }

    @Transactional(readOnly = true)
    public List<Report> getMatchReports(Long matchId) {
        // Get all reports for this match (IN_MATCH type, all statuses)
        return reportRepository.findAllInMatchReportsByMatchId(matchId);
    }

    @Transactional
    public int markAllReportsAsReadByMatchId(Long matchId, Long tournamentLeaderId) {
        // Verify match exists and TL owns the tournament
        Match match = matchRepository.findByIdWithDetails(matchId)
                .orElseThrow(() -> new RuntimeException("Trận đấu không tồn tại"));

        // Verify tournament ownership
        if (match.getBracketRound() == null 
                || match.getBracketRound().getBracket() == null
                || match.getBracketRound().getBracket().getTournament() == null
                || match.getBracketRound().getBracket().getTournament().getCreatedBy() == null
                || !Objects.equals(match.getBracketRound().getBracket().getTournament().getCreatedBy().getId(), tournamentLeaderId)) {
            throw new RuntimeException("Bạn không có quyền truy cập trận đấu này");
        }

        // Get all unread reports for this match
        List<Report> unreadReports = reportRepository.findUnreadInMatchReportsByMatchId(matchId);
        
        // Mark all as read
        for (Report report : unreadReports) {
            report.setIsRead(true);
        }
        
        reportRepository.saveAll(unreadReports);
        return unreadReports.size();
    }

    /**
     * Tournament Leader manually bans a user without a report
     */
    @Transactional
    public BanDTO manualBanUser(com.g96.base.dto.report.ManualBanRequest request, Long tournamentLeaderId, MultipartFile[] evidenceFiles) {
        try {
            System.out.println("=== Starting manual ban process ===");
            // Find tournament leader
            User tournamentLeader = userRepository.findById(tournamentLeaderId)
                    .orElseThrow(() -> new RuntimeException("Tournament Leader không tồn tại"));
            System.out.println("Found tournament leader: " + tournamentLeader.getEmail());

            // Find user by email
            User user = userRepository.findByEmail(request.getUserEmail());
            if (user == null) {
                throw new RuntimeException("Không tìm thấy người chơi với email: " + request.getUserEmail());
            }
            System.out.println("Found user to ban: " + user.getEmail());

            // Check if user is already banned by this tournament leader (ACTIVE bans only)
            boolean alreadyBanned = banRepository.existsByUserIdAndCreatedByIdAndScopeAndStatus(
                    user.getId(), 
                    tournamentLeaderId, 
                    Ban.BanScope.TOURNAMENT_LEADER,
                    Ban.BanStatus.ACTIVE
            );
            
            if (alreadyBanned) {
                throw new RuntimeException("Người chơi này đã bị cấm trong các giải đấu của bạn");
            }

            // Upload evidence files
            System.out.println("Uploading " + (evidenceFiles != null ? evidenceFiles.length : 0) + " evidence files");
            List<String> evidenceUrls = new ArrayList<>();
            if (evidenceFiles != null && evidenceFiles.length > 0) {
                for (MultipartFile file : evidenceFiles) {
                    if (file != null && !file.isEmpty()) {
                        try {
                            String url = cloudinaryService.uploadImage(file).join();
                            evidenceUrls.add(url);
                            System.out.println("Uploaded evidence: " + url);
                        } catch (Exception e) {
                            System.err.println("Failed to upload evidence file: " + e.getMessage());
                            throw new RuntimeException("Không thể tải lên bằng chứng: " + e.getMessage());
                        }
                    }
                }
            }

            if (evidenceUrls.isEmpty()) {
                throw new RuntimeException("Bắt buộc phải có ít nhất một bằng chứng");
            }
            System.out.println("Total evidence URLs: " + evidenceUrls.size());

            // Calculate expire date and ban duration text
            LocalDateTime expireDate = null;
            String banDurationText = "Vĩnh viễn";
            
            if (request.getBanDurationDays() != null && request.getBanDurationDays() > 0) {
                expireDate = LocalDateTime.now().plusDays(request.getBanDurationDays());
                int days = request.getBanDurationDays();
                
                if (days >= 365) {
                    int years = days / 365;
                    banDurationText = years + " năm";
                } else if (days >= 30) {
                    int months = days / 30;
                    banDurationText = months + " tháng";
                } else {
                    banDurationText = days + " ngày";
                }
            }
            System.out.println("Ban duration: " + banDurationText);

            // Create ban
            System.out.println("Creating ban entity...");
            Ban ban = new Ban();
            ban.setUser(user);
            ban.setReferee(tournamentLeader); // Set referee to tournament leader for manual bans
            ban.setCreatedBy(tournamentLeader);
            ban.setScope(Ban.BanScope.TOURNAMENT_LEADER);
            ban.setStatus(Ban.BanStatus.ACTIVE);
            ban.setExpireDate(expireDate);
            ban.setBanDurationText(banDurationText);
            ban.setCreatedDate(LocalDateTime.now());
            ban.setReason(request.getReason());
            
            System.out.println("Setting evidence URLs: " + evidenceUrls);
            ban.setEvidenceUrls(evidenceUrls); // Store all evidence URLs
            System.out.println("Evidence URLs set successfully");
            
            ban.setReport(null); // No report for manual bans
            ban.setTournament(null); // Manual ban applies to all tournaments by this leader
            
            System.out.println("Saving ban to database...");
            Ban savedBan = banRepository.save(ban);
            System.out.println("Ban saved successfully with ID: " + savedBan.getId());

            // Send notifications after saving (don't fail if notification fails)
            try {
                sendManualBanNotifications(savedBan, user, tournamentLeader, request.getReason(), banDurationText, expireDate, evidenceUrls);
            } catch (Exception e) {
                System.err.println("Failed to send ban notifications, but ban was saved successfully: " + e.getMessage());
                e.printStackTrace();
            }

            System.out.println("=== Manual ban process completed successfully ===");
            return convertBanToDTO(savedBan);
        } catch (Exception e) {
            System.err.println("=== Manual ban process failed ===");
            System.err.println("Error: " + e.getMessage());
            e.printStackTrace();
            throw e;
        }
    }

    /**
     * Send notifications for manual ban (async, separate from main transaction)
     */
    private void sendManualBanNotifications(Ban ban, User user, User tournamentLeader, String reason, 
                                           String banDurationText, LocalDateTime expireDate, List<String> evidenceUrls) {
        // Send notification to user
        try {
            Map<String, Object> variables = new HashMap<>();
            variables.put("userName", user.getName());
            variables.put("reason", reason);
            variables.put("duration", banDurationText);
            variables.put("tournamentLeaderName", tournamentLeader.getName());
            variables.put("expireDate", expireDate != null ? 
                expireDate.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")) : 
                "Vĩnh viễn");
            
            // Add data for notification (can be displayed in notification dropdown/detail page)
            Map<String, Object> notificationData = new HashMap<>();
            notificationData.put("banId", ban.getId());
            notificationData.put("reason", reason);
            notificationData.put("duration", banDurationText);
            notificationData.put("expireDate", expireDate != null ? 
                expireDate.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")) : 
                "Vĩnh viễn");
            notificationData.put("tournamentLeaderName", tournamentLeader.getName());
            notificationData.put("evidenceUrls", evidenceUrls);
            
            notificationService.send(
                user.getId(),
                "MANUAL_BAN",
                variables,
                notificationData,
                "/user-profile", // Action URL to user profile where they can see ban details
                false
            );
            System.out.println("Notification sent successfully");
        } catch (Exception e) {
            System.err.println("Failed to send notification: " + e.getMessage());
            e.printStackTrace();
        }

        // Send email notification
        try {
            System.out.println("=== Attempting to send email ===");
            Map<String, Object> emailVariables = new HashMap<>();
            emailVariables.put("userName", user.getName());
            emailVariables.put("reason", reason);
            emailVariables.put("duration", banDurationText);
            emailVariables.put("expireDate", expireDate != null ? 
                expireDate.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")) : 
                "Không giới hạn");
            emailVariables.put("tournamentLeaderName", tournamentLeader.getName());
            emailVariables.put("evidenceUrls", evidenceUrls);
            
            System.out.println("Email to: " + user.getEmail());
            System.out.println("Email variables: " + emailVariables);
            
            mailService.sendTemplateEmail(
                new String[]{user.getEmail()},
                "Thông báo bị cấm tham gia giải đấu",
                "email/ban-notification",
                emailVariables,
                null
            );
            System.out.println("Email sent successfully");
        } catch (Exception e) {
            System.err.println("Failed to send email: " + e.getMessage());
            e.printStackTrace();
        }
    }
}
