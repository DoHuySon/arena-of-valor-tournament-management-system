package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.g96.base.model.Notification;
import com.g96.base.model.NotificationPreference;
import com.g96.base.model.User;
import com.g96.base.repository.NotificationPreferenceRepository;
import com.g96.base.repository.NotificationRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IMailService;
import com.g96.base.service.INotificationService;
import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService implements INotificationService {

    private final NotificationRepository notiRepo;
    private final NotificationPreferenceRepository prefRepo;
    private final UserRepository userRepo;
    private final SimpMessagingTemplate messagingTemplate;
    private final IMailService mailService;
    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    public void send(Long userId, String type, Map<String, Object> vars,
            Map<String, Object> data, String actionUrl, boolean forceEmail) {

        User user = userRepo.findById(userId).orElseThrow();

        boolean webEnabled = prefRepo.findByUserIdAndType(userId, type)
                .map(NotificationPreference::isWebEnabled)
                .orElse(true);
        if (!webEnabled)
            return;

        String title = switch (type) {
            case "TEAM_INVITE" -> vars.get("captainName") + " mời bạn vào đội " + vars.get("teamName");
            case "TOURNAMENT_INVITE" ->
                vars.get("captainName") + " mời bạn tham gia giải đấu " + vars.get("tournamentName");
            case "TOURNAMENT_REGISTRATION_SUCCESS" ->
                "Đăng ký giải đấu thành công • " + vars.get("tournamentName") + " - Đội " + vars.get("teamName");
            case "PAYMENT_REMINDER" -> "Nhắc thanh toán • " + vars.get("tournamentTitle");
            case "TEAM_ACCEPTED" -> "Chào mừng đến với đội " + vars.get("teamName");
            case "TEAM_INVITE_ACCEPTED" ->
                vars.get("inviteeName") + " đã chấp nhận lời mời vào đội " + vars.get("teamName");
            case "TEAM_INVITE_DECLINED" ->
                vars.get("inviteeName") + " đã từ chối lời mời vào đội " + vars.get("teamName");
            case "TOURNAMENT_INVITE_ACCEPTED" ->
                vars.get("inviteeName") + " đã chấp nhận tham gia giải đấu " + vars.get("tournamentName");
            case "TOURNAMENT_INVITE_DECLINED" ->
                vars.get("inviteeName") + " đã từ chối tham gia giải đấu " + vars.get("tournamentName");
            case "USER_BANNED" -> "Tài khoản của bạn đã bị cấm thi đấu";
            case "BAN_REQUEST" -> "Yêu cầu cấm người chơi " + vars.get("userName");
            case "BAN_APPROVED" -> "Yêu cầu cấm đã được chấp thuận - " + vars.get("userName");
            case "BAN_REJECTED" -> "Yêu cầu cấm đã bị từ chối - " + vars.get("userName");
            case "TOURNAMENT_CANCELLED" -> "Giải đấu " + vars.get("tournamentName") + " đã bị hủy";
            case "TOURNAMENT_CANCELLED_REFUND" ->
                "Hoàn tiền giải đấu " + vars.get("tournamentName") + " - Vui lòng cập nhật thông tin ngân hàng";
            case "BRACKET_PUBLISHED" ->
                "Bảng đấu đã được công bố • " + vars.get("tournamentName");
            case "SCHEDULE_PUBLISHED" ->
                "Lịch thi đấu đã được công bố • " + vars.get("tournamentName");
            default -> "Thông báo từ ATMS";
        };

        Notification noti = Notification.builder()
                .user(user)
                .type(type)
                .title(title)
                .message(title)
                .dataJson(toJson(data))
                .actionUrl(actionUrl)
                .createdAt(LocalDateTime.now())
                .build();

        noti = notiRepo.save(noti);

        messagingTemplate.convertAndSend("/queue/notifications/" + userId, noti);

        // Skip email for response notification types (accepted/declined)
        boolean isResponseType = type.endsWith("_ACCEPTED") || type.endsWith("_DECLINED");
        boolean emailEnabled = !isResponseType && (forceEmail || prefRepo.findByUserIdAndType(userId, type)
                .map(NotificationPreference::isEmailEnabled)
                .orElse(true));

        if (emailEnabled) {
            String templateName = getEmailTemplateName(type); // SỬA LỖI 1: DÙNG METHOD RIÊNG

            mailService.sendTemplateEmail(
                    new String[] { user.getEmail() },
                    title,
                    templateName, // ← đã đúng tên file
                    vars,
                    null);
        }
    }

    private String getEmailTemplateName(String type) {
        return switch (type) {
            case "TEAM_INVITE" -> "email/team-invite";
            case "TOURNAMENT_INVITE" -> "email/tournament-invite";
            case "TOURNAMENT_REGISTRATION_SUCCESS" -> "email/tournament-registration-success";
            case "PAYMENT_REMINDER" -> "email/payment-reminder";
            case "TEAM_ACCEPTED" -> "email/team-accepted";
            case "TOURNAMENT_START" -> "email/tournament-start";
            case "USER_BANNED" -> "email/user-banned";
            case "BAN_REQUEST" -> "email/ban-request";
            case "BAN_APPROVED" -> "email/ban-approved";
            case "BAN_REJECTED" -> "email/ban-rejected";
            case "TEAM_INVITE_ACCEPTED",
                    "TEAM_INVITE_DECLINED",
                    "TOURNAMENT_INVITE_ACCEPTED",
                    "TOURNAMENT_INVITE_DECLINED" ->
                "email/default"; // dùng template chung, tránh cần template riêng
            case "TOURNAMENT_CANCELLED" -> "email/tournament-cancelled";
            case "TOURNAMENT_CANCELLED_REFUND" -> "email/tournament-cancelled-refund";
            case "BRACKET_PUBLISHED" -> "email/default";
            case "SCHEDULE_PUBLISHED" -> "email/default";
            default -> "email/default";
        };
    }

    @Override
    public Page<Notification> getUserNotifications(Long userId, int page, int size) {
        return notiRepo.findByUserIdAndDeletedFalseOrderByCreatedAtDesc(
                userId, PageRequest.of(page, size));
    }

    @Override
    public long getUnreadCount(Long userId) {
        return notiRepo.countByUserIdAndReadFalseAndDeletedFalse(userId);
    }

    @Override
    public void markAsRead(Long notiId, Long userId) {
        notiRepo.findById(notiId).ifPresent(n -> {
            if (Long.valueOf(n.getUser().getId()).equals(userId) && !n.isRead()) {
                n.setRead(true);
                notiRepo.save(n);
            }
        });
    }

    @Override
    public void markAllAsRead(Long userId) {
        notiRepo.findByUserIdAndReadFalseAndDeletedFalse(userId).forEach(n -> {
            n.setRead(true);
            notiRepo.save(n);
        });
    }

    @Override
    public void updateInvitationStatus(Long userId, Long inviteId, String type, String status) {
        // Tìm tất cả notification của user với type tương ứng (bao gồm cả đã đọc)
        List<Notification> notifications = notiRepo.findByUserIdAndDeletedFalse(userId);

        for (Notification noti : notifications) {

            if (!noti.getType().equals(type))
                continue;

            try {
                @SuppressWarnings("unchecked")
                Map<String, Object> data = mapper.readValue(noti.getDataJson(), Map.class);
                Object idObj = data.get("inviteId");
                if (idObj == null)
                    idObj = data.get("id");

                if (idObj != null) {
                    Long notiInviteId = null;
                    if (idObj instanceof Integer) {
                        notiInviteId = ((Integer) idObj).longValue();
                    } else if (idObj instanceof Long) {
                        notiInviteId = (Long) idObj;
                    }

                    if (notiInviteId != null && notiInviteId.equals(inviteId)) {
                        data.put("status", status);
                        noti.setDataJson(toJson(data));
                        noti.setCreatedAt(LocalDateTime.now());
                        notiRepo.save(noti);
                        break;
                    }
                }
            } catch (Exception e) {
            }
        }
    }

    private String toJson(Object o) {
        try {
            return mapper.writeValueAsString(o);
        } catch (JsonProcessingException e) {
            return "{}";
        }
    }
}