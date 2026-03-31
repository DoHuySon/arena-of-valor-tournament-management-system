package com.g96.base.service;

import java.util.List;

import com.g96.base.dto.BanApprovalRequest;
import com.g96.base.dto.BanDTO;
import com.g96.base.model.User;

public interface IBanService {
    
    BanDTO approveBan(BanApprovalRequest request, User approver);
    
    List<BanDTO> getPendingBans();
    
    List<BanDTO> getApprovedBans();
    
    BanDTO unbanUser(Long banId);
    
    List<BanDTO> getAllBans();
    
    boolean isUserBanned(Long userId);
}
