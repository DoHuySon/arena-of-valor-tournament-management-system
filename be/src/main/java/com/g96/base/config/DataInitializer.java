package com.g96.base.config;

import com.g96.base.model.Role;
import com.g96.base.model.User;
import com.g96.base.repository.RoleRepository;
import com.g96.base.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements ApplicationRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AdminProperties adminProperties;

    @Override
    public void run(ApplicationArguments args) {
        log.info("Starting data initialization...");

        initializeRoles();

        initializeAdmin();

        log.info("Data initialization completed successfully!");
    }

    private void initializeRoles() {
        String[] roles = { "PLAYER", "ADMIN", "TOURNAMENT_LEADER", "REFEREE" };

        for (String roleName : roles) {
            if (!roleRepository.existsByName(roleName)) {
                Role role = Role.builder()
                        .name(roleName)
                        .build();
                roleRepository.save(role);
                log.info("Created role: {}", roleName);
            } else {
                log.info("Role already exists: {}", roleName);
            }
        }
    }

    private void initializeAdmin() {
        String adminEmail = adminProperties.getEmail();
        String adminPassword = adminProperties.getPassword();
        String adminName = adminProperties.getName();

        if (adminEmail == null || adminEmail.isEmpty()) {
            log.warn("Admin email not configured in application.properties. Skipping admin initialization.");
            return;
        }

        if (adminPassword == null || adminPassword.isEmpty()) {
            log.warn("Admin password not configured in application.properties. Skipping admin initialization.");
            return;
        }

        Role adminRole = roleRepository.findByName("ADMIN")
                .orElseThrow(() -> new RuntimeException("ADMIN role not found"));

        List<User> existingAdmins = userRepository.findByRoleId(adminRole.getId());

        if (existingAdmins.isEmpty()) {
            User admin = User.builder()
                    .name(adminName != null ? adminName : "Admin")
                    .email(adminEmail)
                    .password(passwordEncoder.encode(adminPassword))
                    .role(adminRole)
                    .isEnabled(true)
                    .isAccountNonExpired(true)
                    .isAccountNonLocked(true)
                    .isCredentialsNonExpired(true)
                    .build();

            userRepository.save(admin);
            log.info("Created new admin user: {}", adminEmail);
        } else {
            User existingAdmin = existingAdmins.get(0);

            if (adminProperties.isReset()) {
                existingAdmin.setPassword(passwordEncoder.encode(adminPassword));
                existingAdmin.setEmail(adminEmail);
                existingAdmin.setName(adminName != null ? adminName : existingAdmin.getName());
                userRepository.save(existingAdmin);
                log.warn("Admin password has been RESET! Email: {}", adminEmail);
                log.warn("Please set app.admin.reset=false in application.properties after reset!");
            } else {
                log.info("Admin user already exists: {} (ID: {})", existingAdmin.getEmail(), existingAdmin.getId());
                log.info("To reset admin password, set app.admin.reset=true in application.properties");
            }
        }
    }
}
