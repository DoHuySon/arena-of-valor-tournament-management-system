package com.g96.base.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Data;
import java.util.List;

@Data
public class TeamRegistrationDTO {
    private Long id;
    private Long tournamentId;
    private String tournamentName;
    private String tournamentBanner;
    private String status;
    private String tournamentStatus; // Tournament status (e.g., REGISTRATION_OPEN, ONGOING, FINISHED)
    private LocalDateTime registrationDate;
    private LocalDateTime deadline;
    private LocalDate startDate;
    private int rosterCount;
    private List<RosterMemberDTO> roster;
}
