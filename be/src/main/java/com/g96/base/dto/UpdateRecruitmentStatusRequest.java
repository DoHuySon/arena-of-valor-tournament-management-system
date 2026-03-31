package com.g96.base.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateRecruitmentStatusRequest {
    @JsonProperty("isRecruiting")
    private boolean isRecruiting;

    private java.util.Set<com.g96.base.enums.Position> positionsNeeded;
    private String description;
}
