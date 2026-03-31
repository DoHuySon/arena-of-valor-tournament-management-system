package com.g96.base.dto;

import java.time.LocalDate;
import java.util.List;

import com.g96.base.enums.Gender;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UserDTO {
    private Long id;
    private String name;
    private String email;
    private String phoneNumber;
    private String avatarUrl;
    private LocalDate dateOfBirth;
    private Gender gender;
    private String identityCard;
    private LocalDate identityCardIssueDate;
    private String identityCardIssuePlace;
    private String identityCardFrontImage;
    private String identityCardBackImage;
    private String studentCardImage;
    private String role;
    private boolean isEnabled;
    private boolean isAccountNonLocked;
    private List<TournamentDTO> tournaments;
    private Integer tournamentCount;
    private Integer tournamentParticipatedCount;
    private String bankName;
    private String bankAccountNumber;
    private String bankAccountOwnerName;
}
