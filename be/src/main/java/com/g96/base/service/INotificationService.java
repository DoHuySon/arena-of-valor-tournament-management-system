package com.g96.base.service;

import java.util.Map;

import org.springframework.data.domain.Page;

import com.g96.base.model.Notification;

public interface INotificationService {

    void send(Long userId, String type, Map<String, Object> vars,
            Map<String, Object> data, String actionUrl, boolean forceEmail);

    Page<Notification> getUserNotifications(Long userId, int page, int size);

    long getUnreadCount(Long userId);

    void markAsRead(Long notiId, Long userId);

    void markAllAsRead(Long userId);

    void updateInvitationStatus(Long userId, Long inviteId, String type, String status);

}
