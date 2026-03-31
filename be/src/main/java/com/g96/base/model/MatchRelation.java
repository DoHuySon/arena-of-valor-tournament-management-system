package com.g96.base.model;

import com.g96.base.enums.ChildPosition;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "match_relations", uniqueConstraints = {
        @UniqueConstraint(columnNames = { "parent_match_id", "child_position" })
})
public class MatchRelation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_match_id", nullable = false)
    private Match parentMatch;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "child_match_id", nullable = false)
    private Match childMatch;

    @Enumerated(EnumType.STRING)
    @JoinColumn(name = "child_position", nullable = false)
    private ChildPosition childPosition;
}
