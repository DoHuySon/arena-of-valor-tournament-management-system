package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Builder
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegistrationInfoResponse {
    private Long registrationId;
    private Long teamId;
    private Long leaderId;
    private String teamName;
    private String status;
}
