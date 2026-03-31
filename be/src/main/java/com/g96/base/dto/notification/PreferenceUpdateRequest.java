package com.g96.base.dto.notification;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PreferenceUpdateRequest {
    private boolean webEnabled;
    private boolean emailEnabled;
}