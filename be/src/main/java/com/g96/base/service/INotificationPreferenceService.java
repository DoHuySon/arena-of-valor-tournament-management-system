package com.g96.base.service;

import com.g96.base.model.NotificationPreference;

import java.util.List;

public interface INotificationPreferenceService {

    List<NotificationPreference> getCurrentUserPreferences();

    void updatePreference(String type, boolean webEnabled, boolean emailEnabled);

    void setAllWebEnabled(boolean enabled);

    void setAllEmailEnabled(boolean enabled);
}