package com.g96.base.dto;

import com.g96.base.enums.IneligibleReason;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@NoArgsConstructor
@AllArgsConstructor
@Data
public class EligibleResponse {

    private boolean isEligible;
    private IneligibleReason ineligibleReason;
    private String detailMessage;
    public EligibleResponse(boolean isEligible, String detailMessage) {
        this.isEligible = isEligible;
        this.detailMessage = detailMessage;
    }

}
