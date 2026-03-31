package com.g96.base.dto.notification;

import lombok.*;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationCountResponse {
    private int code;
    private String message;
    private Long data;
}