package com.g96.base.service.Impl;

import com.g96.base.model.NotificationPreference;
import com.g96.base.model.User;
import com.g96.base.repository.NotificationPreferenceRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.INotificationPreferenceService;
import com.g96.base.service.IUserService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class NotificationPreferenceService implements INotificationPreferenceService {

    private final NotificationPreferenceRepository prefRepo;
    private final IUserService userService;
    private final UserRepository userRepo;

    public NotificationPreferenceService(
            NotificationPreferenceRepository prefRepo,
            IUserService userService,
            UserRepository userRepo) {
        this.prefRepo = prefRepo;
        this.userService = userService;
        this.userRepo = userRepo;
    }

    private User getCurrentUser() {
        return userService.getAuthenticatedUser();
    }

    private Long getCurrentUserId() {
        return getCurrentUser().getId();
    }

    @Override
    public List<NotificationPreference> getCurrentUserPreferences() {
        Long userId = getCurrentUserId();
        if (prefRepo.findByUserId(userId).isEmpty()) {
            createDefaultPreferences(userId);
        }
        return prefRepo.findByUserId(userId);
    }

    @Override
    public void updatePreference(String type, boolean webEnabled, boolean emailEnabled) {
        Long userId = getCurrentUserId();

        Optional<NotificationPreference> opt = prefRepo.findByUserIdAndType(userId, type);

        NotificationPreference pref = opt.orElseGet(() -> NotificationPreference.builder()
                .user(getCurrentUser())
                .type(type)
                .build());

        pref.setWebEnabled(webEnabled);
        pref.setEmailEnabled(emailEnabled);

        prefRepo.save(pref);
    }

    @Override
    public void setAllWebEnabled(boolean enabled) {
        Long userId = getCurrentUserId();
        List<NotificationPreference> prefs = prefRepo.findByUserId(userId);
        prefs.forEach(p -> p.setWebEnabled(enabled));
        prefRepo.saveAll(prefs);
    }

    @Override
    public void setAllEmailEnabled(boolean enabled) {
        Long userId = getCurrentUserId();
        List<NotificationPreference> prefs = prefRepo.findByUserId(userId);
        prefs.forEach(p -> p.setEmailEnabled(enabled));
        prefRepo.saveAll(prefs);
    }

    private void createDefaultPreferences(Long userId) {
        User user = userRepo.findById(userId).orElseThrow();

        String[] defaultTypes = {
                "TEAM_INVITE",
                "TOURNAMENT_INVITE",
                "PAYMENT_REMINDER",
                "TEAM_ACCEPTED",
                "TOURNAMENT_START",
                "MATCH_RESULT",
                "SYSTEM_ANNOUNCEMENT"
        };

        for (String type : defaultTypes) {
            NotificationPreference pref = NotificationPreference.builder()
                    .user(user)
                    .type(type)
                    .webEnabled(true)
                    .emailEnabled(true)
                    .build();
            prefRepo.save(pref);
        }
    }
}