package com.g96.base.model;

import com.g96.base.enums.Position;
import com.g96.base.enums.TeamMemberRole;

import jakarta.persistence.Column;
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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "tournament_rosters")
public class TournamentRoster {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tournament_registration_id", nullable = false)
    private TournamentRegistration tournamentRegistration;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String realName; // Tên thật

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Position position; // Vị trí chơi chính

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TeamMemberRole role; // Vai trò trong team

    private String gameId; // ID trong game Arena of Valor

    private String inGameName; // Tên trong game

}
