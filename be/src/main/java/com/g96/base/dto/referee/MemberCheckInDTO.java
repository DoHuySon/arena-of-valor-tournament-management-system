package com.g96.base.dto.referee;

import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MemberCheckInDTO {
    private Long rosterId;
    private Long userId;
    private String realName;
    private String inGameName;
    private String gameId;
    private String position;
    private String role;
    private String userAvatar;
    private String email;
    private String phoneNumber;
    private LocalDate dateOfBirth;
    private String gender;
    
    // Identity Card info
    private String identityCard;
    private LocalDate identityCardIssueDate;
    private String identityCardIssuePlace;
    private String identityCardFrontImage;
    private String identityCardBackImage;
    
    // Student Card info
    private String studentCardImage;
    
    private boolean isBanned;
    private boolean isCheckedIn;
    
    // Ban info details
    private String banStatus; // PENDING, APPROVED, REJECTED, NORMAL
    private String banReason;
    private java.time.LocalDateTime banStartDate;
    private java.time.LocalDateTime banEndDate;
    private String banDuration;
    
    // Report status
    private String reportStatus; // PENDING, APPROVED, REJECTED, null
}
