package com.g96.base.dto;

import com.g96.base.enums.RuleType;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class TournamentCreateDTO {
    private String title;
    private LocalDate ongoingStartDate;
    private LocalDate endDate;
    private Long seasonId;
    private String organizationUnit;
    private String bannerUrl;
    private String description;
    private Integer numberOfTeam;
    private String competitionLocation;
    private LocalDateTime publishDate;
    private LocalDateTime registrationOpenDate;
    private LocalDateTime registrationCloseDate;
    private LocalDateTime requestDate;
    private Long createdByUserId;
    private Long registrationFee;
    private List<PrizeDTO> prizes;
    private List<TimelineDTO> timelines;
    private List<RegulationDTO> regulations;
    private List<RuleDTO> rules;

    @Data
    public static class PrizeDTO {
        private Integer rank;
        private String prizeName;
        private Long amount;
        private String description;
    }

    @Data
    public static class TimelineDTO {
        private String title;
        private LocalDateTime startDate;
        private LocalDateTime endDate;
    }
    @Data
    public static class RegulationDTO {
        private String ruleTitle;
        private String ruleContent;
    }
    @Data
    public static class RuleDTO {
        private String ruleKey;
        private RuleType ruleType;
        private String value;
        private String description;
        private Boolean isRequired;

        public Boolean getIsRequired() {
            return isRequired != null ? isRequired : false; // Đảm bảo không null
        }

        public void setIsRequired(Boolean isRequired) {
            this.isRequired = isRequired != null ? isRequired : false;
        }
    }
}