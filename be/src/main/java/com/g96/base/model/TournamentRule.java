package com.g96.base.model;

import com.g96.base.enums.RuleType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
@Entity
@Table(name = "tournament_rules", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"tournament_id", "rule_key"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentRule {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "tournament_id", nullable = false)
    private Tournament tournament;

    @Column(name = "rule_key", nullable = false, length = 100)
    private String ruleKey;

    @Enumerated(EnumType.STRING)
    @Column(name = "rule_type", nullable = false)
    private RuleType ruleType;

    @Column(nullable = false, length = 255)
    private String value;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "is_required", nullable = false, columnDefinition = "TINYINT(1) DEFAULT 0")
    private Boolean isRequired = false; // Giá trị mặc định

    @Column(name = "created_at", nullable = false)
    private LocalDate createdAt;

    // Getter và Setter
    public Boolean getIsRequired() {
        return isRequired;
    }

    public void setIsRequired(Boolean isRequired) {
        this.isRequired = isRequired != null ? isRequired : false; // Đảm bảo không null
    }
}