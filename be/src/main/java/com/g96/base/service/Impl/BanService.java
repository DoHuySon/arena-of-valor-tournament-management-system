package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.BanApprovalRequest;
import com.g96.base.dto.BanDTO;
import com.g96.base.model.Ban;
import com.g96.base.model.Ban.BanStatus;
import com.g96.base.model.User;
import com.g96.base.repository.BanRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IBanService;
import com.g96.base.service.INotificationService;

@Service
public class BanService implements IBanService {

    @Autowired
    private BanRepository banRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private INotificationService notificationService;

    @Transactional
    public BanDTO approveBan(BanApprovalRequest request, User approver) {
        Ban ban = banRepository.findById(request.getBanId())
                .orElseThrow(() -> new RuntimeException("Ban request not found"));

        if (ban.getStatus() != BanStatus.ACTIVE) {
            throw new RuntimeException("Ban is not in ACTIVE status");
        }

        if (request.getApproved()) {
            ban.setStatus(BanStatus.ACTIVE);
            
            // Calculate expireDate and banDurationText based on request
            LocalDateTime expireDate = null;
            String banDurationText = "Vĩnh viễn";
            
            if (request.getCustomBanDays() != null && request.getCustomBanDays() > 0) {
                // Use custom days
                int days = request.getCustomBanDays();
                expireDate = LocalDateTime.now().plusDays(days);
                banDurationText = days + " ngày";
            } else if (request.getBanDurationMonths() != null && request.getBanDurationMonths() > 0) {
                // Calculate from current date + months
                int months = request.getBanDurationMonths();
                expireDate = LocalDateTime.now().plusMonths(months);
                banDurationText = months + " tháng";
            }
            // If both are null, expireDate remains null (permanent ban) and banDurationText = "Vĩnh viễn"
            
            ban.setExpireDate(expireDate);
            ban.setBanDurationText(banDurationText);
        } else {
            ban.setStatus(BanStatus.REVOKED);
        }

        ban = banRepository.save(ban);
        
        // Send notifications
        if (request.getApproved()) {
            // Notify the banned user
            Map<String, Object> userVars = new HashMap<>();
            userVars.put("userName", ban.getUser().getName());
            userVars.put("reason", ban.getReport() != null ? ban.getReport().getReason() : "Vi phạm quy định");
            userVars.put("banDuration", ban.getBanDurationText());
            userVars.put("expireDate", ban.getExpireDate() != null ? ban.getExpireDate().toString() : "Vĩnh viễn");
            
            Map<String, Object> userData = new HashMap<>();
            userData.put("banId", ban.getId());
            
            notificationService.send(
                ban.getUser().getId(),
                "USER_BANNED",
                userVars,
                userData,
                "/profile",
                true
            );
            
            // Notify the referee about approval
            Map<String, Object> refereeVars = new HashMap<>();
            refereeVars.put("userName", ban.getUser().getName());
            refereeVars.put("banDuration", ban.getBanDurationText());
            refereeVars.put("approverName", approver.getName());
            
            Map<String, Object> refereeData = new HashMap<>();
            refereeData.put("banId", ban.getId());
            refereeData.put("userId", ban.getUser().getId());
            refereeData.put("userName", ban.getUser().getName());
            refereeData.put("banDuration", ban.getBanDurationText());
            // Only send expireDate if it exists (null = permanent ban, frontend will show "Vĩnh viễn")
            if (ban.getExpireDate() != null) {
                refereeData.put("expireDate", ban.getExpireDate().toString());
            }
            refereeData.put("approverName", approver.getName());
            refereeData.put("approverAvatar", approver.getAvatarUrl());
            
            // Note: Notifications to referee removed because Ban no longer has referee field
            // Referee gets notified through Report system instead
        }
        
        return convertToDTO(ban);
    }

    public List<BanDTO> getPendingBans() {
        // Note: PENDING status no longer exists in new Ban system
        return banRepository.findByStatus(BanStatus.ACTIVE).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<BanDTO> getApprovedBans() {
        return banRepository.findByStatus(BanStatus.ACTIVE).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public BanDTO unbanUser(Long banId) {
        Ban ban = banRepository.findById(banId)
                .orElseThrow(() -> new RuntimeException("Ban not found"));
        
        if (ban.getStatus() != BanStatus.ACTIVE) {
            throw new RuntimeException("Only active bans can be revoked");
        }
        
        ban.setStatus(BanStatus.REVOKED);

        ban = banRepository.save(ban);
        return convertToDTO(ban);
    }

    public List<BanDTO> getAllBans() {
        return banRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public boolean isUserBanned(Long userId) {
        return banRepository.hasActiveBan(userId);
    }

    private BanDTO convertToDTO(Ban ban) {
        return BanDTO.builder()
                .id(ban.getId())
                .userId(ban.getUser().getId())
                .userName(ban.getUser().getName())
                .userAvatar(ban.getUser().getAvatarUrl())
                .refereeId(ban.getReferee() != null ? ban.getReferee().getId() : null)
                .refereeName(ban.getReferee() != null ? ban.getReferee().getUsername() : null)
                .reportId(ban.getReport() != null ? ban.getReport().getId() : null)
                .tournamentId(ban.getTournament() != null ? ban.getTournament().getId() : null)
                .tournamentName(ban.getTournament() != null ? ban.getTournament().getTitle() : null)
                .scope(ban.getScope() != null ? ban.getScope().name() : null)
                .status(ban.getStatus().name())
                .expireDate(ban.getExpireDate())
                .banDurationText(ban.getBanDurationText())
                .createdDate(ban.getCreatedDate())
                .createdBy(ban.getCreatedBy() != null ? ban.getCreatedBy().getUsername() : null)
                .approvedBy(ban.getCreatedBy() != null ? ban.getCreatedBy().getId() : null)
                .approvedByName(ban.getCreatedBy() != null ? ban.getCreatedBy().getName() : null)
                .build();
    }
}
