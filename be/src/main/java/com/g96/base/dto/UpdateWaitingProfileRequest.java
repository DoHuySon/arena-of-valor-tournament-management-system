package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class UpdateWaitingProfileRequest {
    private String mainPosition;
    private String subPosition;
    private String description;
}
