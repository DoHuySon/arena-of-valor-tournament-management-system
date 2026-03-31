package com.g96.base.dto.notification;

import com.g96.base.model.Notification;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import org.springframework.data.domain.Page;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationPageResponse {
    private int code;
    private String message;
    private Page<Notification> data;
}