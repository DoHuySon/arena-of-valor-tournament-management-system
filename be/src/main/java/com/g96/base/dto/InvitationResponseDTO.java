package com.g96.base.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class InvitationResponseDTO {
    @NotBlank(message = "Action is required")
    @Pattern(regexp = "^(accept|decline)$", message = "Action must be either 'accept' or 'decline'")
    private String action;

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }
}