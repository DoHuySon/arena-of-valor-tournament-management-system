package com.g96.base.dto.match;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonSetter;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class MatchUpdateRequest {
    private Integer scoreA;
    private Integer scoreB;
    private Long winnerId;
    private MatchScheduleUpdateDTO schedule;
    private Long tournamentRefereeId;

    // Phase 2: cho phép referee cập nhật state & finish type
    // state được gửi dạng string: "waiting" | "pending" | "running" | "finished"
    private String state;
    // finishType được gửi dạng string: "NORMAL" | "DOUBLE_FORFEIT" | "KNOCKOUT"
    private String finishType;

    @JsonIgnore
    private boolean scoreASet;

    @JsonIgnore
    private boolean scoreBSet;

    @JsonIgnore
    private boolean winnerIdSet;

    @JsonIgnore
    private boolean scheduleSet;

    @JsonIgnore
    private boolean tournamentRefereeIdSet;

    @JsonIgnore
    private boolean stateSet;

    @JsonIgnore
    private boolean finishTypeSet;

    @JsonSetter("scoreA")
    public void assignScoreA(Integer scoreA) {
        this.scoreA = scoreA;
        this.scoreASet = true;
    }

    @JsonSetter("scoreB")
    public void assignScoreB(Integer scoreB) {
        this.scoreB = scoreB;
        this.scoreBSet = true;
    }

    @JsonSetter("winnerId")
    public void assignWinnerId(Long winnerId) {
        this.winnerId = winnerId;
        this.winnerIdSet = true;
    }

    @JsonSetter("schedule")
    public void assignSchedule(MatchScheduleUpdateDTO schedule) {
        this.schedule = schedule;
        this.scheduleSet = true;
    }

    @JsonSetter("tournamentRefereeId")
    public void assignTournamentRefereeId(Long tournamentRefereeId) {
        this.tournamentRefereeId = tournamentRefereeId;
        this.tournamentRefereeIdSet = true;
    }

    @JsonSetter("state")
    public void assignState(String state) {
        this.state = state;
        this.stateSet = true;
    }

    @JsonSetter("finishType")
    public void assignFinishType(String finishType) {
        this.finishType = finishType;
        this.finishTypeSet = true;
    }
}

