package com.g96.base.model;

import java.util.List;

import com.g96.base.enums.SeedingMethod;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.EqualsAndHashCode;

@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "bracket_rules")
public class BracketRule {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name")
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "seeding_method", nullable = false)
    private SeedingMethod seedingMethod = SeedingMethod.TOP_SEED_VS_BOTTOM_SEED;

    @Column(name = "prefer_bye_for_seeded_teams", nullable = false)
    private boolean preferByeForSeededTeams = true;

    @Column(name = "random_factor")
    private Float randomFactor = 0f;

    @Column(name = "random_seed")
    private Integer randomSeed;

    @OneToMany(mappedBy = "bracketRule", fetch = FetchType.LAZY)
    private List<BracketSeedTeam> bracketSeedTeams;

    @OneToOne(mappedBy = "bracketRule", fetch = FetchType.LAZY)
    private BracketVersion bracketVersion;
}
