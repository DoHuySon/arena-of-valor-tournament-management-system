package com.g96.base.model;

import com.g96.base.enums.CheckInStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "team_check_in")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TeamCheckIn {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "registration_id", nullable = false, foreignKey = @ForeignKey(name = "fk_checkin_registration"))
    private TournamentRegistration registration;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "team_id", nullable = false, foreignKey = @ForeignKey(name = "fk_checkin_team"))
    private Team team;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tournament_id", nullable = false, foreignKey = @ForeignKey(name = "fk_checkin_tournament"))
    private Tournament tournament;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "check_in_status", nullable = false, length = 20)
    private CheckInStatus checkInStatus;
    
    @Column(name = "check_in_time")
    private LocalDateTime checkInTime;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "check_in_by", foreignKey = @ForeignKey(name = "fk_checkin_referee"))
    private User checkInByUser; // Referee user
    
    @Column(name = "disqualify_reason", columnDefinition = "TEXT")
    private String disqualifyReason;
    
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (checkInStatus == null) {
            checkInStatus = CheckInStatus.PENDING;
        }
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
