package com.g96.base.service.Impl;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.model.Bracket;
import com.g96.base.model.BracketRound;
import com.g96.base.repository.BracketRoundRepository;
import com.g96.base.service.IBracketRoundService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BracketRoundService implements IBracketRoundService {

    private final BracketRoundRepository bracketRoundRepository;

    // tạo round cho bracket
    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public List<BracketRound> createRoundsForBracket(Bracket bracket, int totalRounds) {
        List<BracketRound> rounds = new ArrayList<>();

        for (int i = 1; i <= totalRounds; i++) {
            int matchCountInRound = (int) Math.pow(2, totalRounds - i);
            BracketRound round = BracketRound.builder()
                    .bracket(bracket)
                    .roundNumber(i)
                    .name(getRoundName(i, totalRounds))
                    .matchCount(matchCountInRound)
                    .isCompleted(false)
                    .build();
            // Commit từng round ngay lập tức
            BracketRound savedRound = bracketRoundRepository.save(round);
            rounds.add(savedRound);
        }

        return rounds;
    }

    @Override
    public String getRoundName(int roundNumber, int totalRounds) {
        int roundsFromEnd = totalRounds - roundNumber + 1;
        switch (roundsFromEnd) {
            case 1:
                return "Final";
            case 2:
                return "Semi-Finals";
            case 3:
                return "Quarter-Finals";
            default:
                return "Round " + roundNumber;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<BracketRound> getRoundsByBracketId(Long bracketId) {
        return bracketRoundRepository.findByBracket_IdOrderByRoundNumberAsc(bracketId);
    }
}
