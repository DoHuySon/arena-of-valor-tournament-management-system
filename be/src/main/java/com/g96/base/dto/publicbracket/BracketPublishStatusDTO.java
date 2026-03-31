package com.g96.base.dto.publicbracket;

import com.g96.base.enums.TournamentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BracketPublishStatusDTO {
    // Publish status
    private Boolean isBracketPublished;
    private Boolean isSchedulePublished;
    private Long publishedBracketVersionId;
    private Long publishedScheduleVersionId;
    
    // Tournament metadata
    private Long tournamentId;
    private String tournamentName;
    private TournamentStatus tournamentStatus;
    private LocalDate startDate;
    private LocalDate endDate;
    private String organizationUnit;
    private String competitionLocation;
    private String bannerUrl;
}

