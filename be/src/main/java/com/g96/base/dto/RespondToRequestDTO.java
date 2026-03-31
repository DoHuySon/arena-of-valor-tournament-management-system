package com.g96.base.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
@Data
public class RespondToRequestDTO {
     @NotBlank(message = "Action is required")
    private String action; // "ACCEPT", "DECLINE", or "BLOCK"
}
