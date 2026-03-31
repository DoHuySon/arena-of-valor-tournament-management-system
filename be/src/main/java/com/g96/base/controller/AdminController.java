package com.g96.base.controller;

import java.util.List;

import com.g96.base.dto.AdminDashboardDTO;
import com.g96.base.service.IAdminService;
import com.g96.base.service.Impl.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.BanApprovalRequest;
import com.g96.base.dto.BanDTO;
import com.g96.base.model.User;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IBanService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final IBanService banService;
    private final UserRepository userRepository;
    private final IAdminService adminService;
    @GetMapping("/bans/pending")
    public ResponseEntity<List<BanDTO>> getPendingBans(Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();
        
        User user = userRepository.findByEmail(userEmail);
        if (user == null || user.getRole() == null || !"ADMIN".equals(user.getRole().getName())) {
            throw new RuntimeException("Access denied. Only admins can access this resource.");
        }
        
        List<BanDTO> pendingBans = banService.getPendingBans();
        return ResponseEntity.ok(pendingBans);
    }

    @GetMapping("/bans/approved")
    public ResponseEntity<List<BanDTO>> getApprovedBans(Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();
        
        User user = userRepository.findByEmail(userEmail);
        if (user == null || user.getRole() == null || !"ADMIN".equals(user.getRole().getName())) {
            throw new RuntimeException("Access denied. Only admins can access this resource.");
        }
        
        List<BanDTO> approvedBans = banService.getApprovedBans();
        return ResponseEntity.ok(approvedBans);
    }

    @GetMapping("/bans")
    public ResponseEntity<List<BanDTO>> getAllBans(Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();
        
        User user = userRepository.findByEmail(userEmail);
        if (user == null || user.getRole() == null || !"ADMIN".equals(user.getRole().getName())) {
            throw new RuntimeException("Access denied. Only admins can access this resource.");
        }
        
        List<BanDTO> allBans = banService.getAllBans();
        return ResponseEntity.ok(allBans);
    }

    @PostMapping("/bans/approve")
    public ResponseEntity<BanDTO> approveBan(@RequestBody BanApprovalRequest request, Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();
        
        User user = userRepository.findByEmail(userEmail);
        if (user == null || user.getRole() == null || !"ADMIN".equals(user.getRole().getName())) {
            throw new RuntimeException("Access denied. Only admins can access this resource.");
        }
        
        BanDTO ban = banService.approveBan(request, user);
        return ResponseEntity.ok(ban);
    }

    @PostMapping("/bans/unban")
    public ResponseEntity<BanDTO> unbanUser(@RequestBody UnbanRequest request, Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();
        
        User user = userRepository.findByEmail(userEmail);
        if (user == null || user.getRole() == null || !"ADMIN".equals(user.getRole().getName())) {
            throw new RuntimeException("Access denied. Only admins can access this resource.");
        }
        
        BanDTO ban = banService.unbanUser(request.getBanId());
        return ResponseEntity.ok(ban);
    }
    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardDTO> getDashboardData() {
        AdminDashboardDTO dashboard = adminService.getDashboardData();
        return ResponseEntity.ok(dashboard);
    }
}

class UnbanRequest {
    private Long banId;

    public Long getBanId() {
        return banId;
    }

    public void setBanId(Long banId) {
        this.banId = banId;
    }
}
