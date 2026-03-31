package com.g96.base.model;

import java.util.List;

import com.g96.base.enums.TournamentRefereeStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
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
@Table(name = "tournament_referees")
public class TournamentReferee {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne
    @JoinColumn(name = "tournament_id", nullable = true) // Cho phép null khi tạo referee chưa assign tournament
    private Tournament tournament;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TournamentRefereeStatus status;

    private String phoneNumber;

    @OneToMany(mappedBy = "referee")
    private List<Match> matches;
}
