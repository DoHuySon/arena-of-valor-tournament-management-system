package com.g96.base.service;

import java.util.List;

import com.g96.base.model.Bracket;
import com.g96.base.model.BracketRound;

public interface IBracketRoundService {
    List<BracketRound> createRoundsForBracket(Bracket bracket, int totalRounds);

    String getRoundName(int roundNumber, int totalRounds);

    List<BracketRound> getRoundsByBracketId(Long bracketId);
}
