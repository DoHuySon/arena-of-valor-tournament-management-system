package com.g96.base.model;

import jakarta.persistence.Embeddable;
import jakarta.persistence.Column;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class WeightConfig {

    @Column(name = "weight_prefer_earlier")
    private Integer preferEarlier = 0;

    @Column(name = "weight_prefer_balanced_venue_usage")
    private Integer preferBalancedVenueUsage = 0;

    @Column(name = "weight_prefer_fair_rest")
    private Integer preferFairRest = 0;
}
