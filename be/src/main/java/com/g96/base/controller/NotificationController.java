package com.g96.base.controller;

import com.g96.base.dto.notification.NotificationCountResponse;
import com.g96.base.dto.notification.NotificationPageResponse;
import com.g96.base.dto.notification.PreferenceUpdateRequest;
import com.g96.base.dto.notification.ToggleAllRequest;
import com.g96.base.model.Notification;
import com.g96.base.model.NotificationPreference;
import com.g96.base.model.RestResponse;
import com.g96.base.model.User;
import com.g96.base.service.INotificationService;
import com.g96.base.service.IUserService;
import com.g96.base.service.INotificationPreferenceService;
import lombok.RequiredArgsConstructor;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final INotificationService notiService;
    private final INotificationPreferenceService prefService;
    private final IUserService userService;

    private Long getCurrentUserId(User user) {
        return userService.getAuthenticatedUser().getId();
    }

    @GetMapping
    public NotificationPageResponse getMyNotifications(
            User user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Page<Notification> result = notiService.getUserNotifications(
                getCurrentUserId(user), page, size);

        return NotificationPageResponse.builder()
                .code(200)
                .message("Success")
                .data(result)
                .build();
    }

    @GetMapping("/unread-count")
    public NotificationCountResponse getUnreadCount(User user) {
        long count = notiService.getUnreadCount(getCurrentUserId(user));
        return NotificationCountResponse.builder()
                .code(200)
                .message("Success")
                .data(count)
                .build();
    }

    @PatchMapping("/{id}/read")
    public RestResponse<Void> markAsRead(@PathVariable Long id, User user) {
        notiService.markAsRead(id, getCurrentUserId(user));
        return RestResponse.<Void>builder()
                .code(200)
                .message("Marked as read")
                .build();
    }

    @PutMapping("/mark-all-read")
    public RestResponse<Void> markAllAsRead(User user) {
        notiService.markAllAsRead(getCurrentUserId(user));
        return RestResponse.<Void>builder()
                .code(200)
                .message("All notifications marked as read")
                .build();
    }

    @GetMapping("/preferences")
    public RestResponse<List<NotificationPreference>> getPreferences(User user) {
        return RestResponse.<List<NotificationPreference>>builder()
                .code(200)
                .message("Success")
                .data(prefService.getCurrentUserPreferences())
                .build();
    }

    @PatchMapping("/preferences/{type}")
    public RestResponse<Void> updatePreference(
            @PathVariable String type,
            @RequestBody PreferenceUpdateRequest request) {

        prefService.updatePreference(type, request.isWebEnabled(), request.isEmailEnabled());
        return RestResponse.<Void>builder().code(200).message("Updated").build();
    }

    @PatchMapping("/preferences/all-web")
    public RestResponse<Void> setAllWeb(@RequestBody ToggleAllRequest request) {
        prefService.setAllWebEnabled(request.isEnabled());
        return RestResponse.<Void>builder().code(200).message("All web updated").build();
    }

    @PatchMapping("/preferences/all-email")
    public RestResponse<Void> setAllEmail(@RequestBody ToggleAllRequest request) {
        prefService.setAllEmailEnabled(request.isEnabled());
        return RestResponse.<Void>builder().code(200).message("All email updated").build();
    }
}