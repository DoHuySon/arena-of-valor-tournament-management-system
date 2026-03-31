package com.g96.base.service.Impl;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import org.springframework.stereotype.Service;

import com.g96.base.dto.bracket.MatchNodeDTO;

@Service
public class GenerateBracketService {

    public MatchNodeDTO buildEmptyBracketTree(int totalTeams) {
        if (totalTeams <= 0) {
            throw new IllegalArgumentException("Total teams must be greater than 0");
        }

        // tính số round cần thiết
        int roundCount = (int) Math.ceil(Math.log(totalTeams) / Math.log(2));
        int totalSlotsNeeded = (int) Math.pow(2, roundCount); // số slot cần thiết ở level leaf

        // sử dụng generateSeedOrder cho TEAM SLOTS (seeding chuẩn 1..N)
        List<Integer> seedOrder = generateSeedOrder(totalSlotsNeeded);

        // đánh dấu các slot nào là bye (seedRank > totalTeams)
        boolean[] isByeSlot = new boolean[totalSlotsNeeded];
        for (int i = 0; i < totalSlotsNeeded; i++) {
            int seedRank = seedOrder.get(i);
            isByeSlot[i] = (seedRank > totalTeams);
        }

        // tạo cây FULL theo các slot; match ở level leaf là bye nếu ít nhất một slot là
        // bye
        MatchNodeDTO root = buildBracketTreeWithSlots(1, roundCount, 0, totalSlotsNeeded, isByeSlot);

        return root;
    }

    private MatchNodeDTO buildBracketTreeWithSlots(int round, int maxRound, int slotStart, int slotEnd,
            boolean[] isByeSlot) {
        MatchNodeDTO node = new MatchNodeDTO();
        node.setRoundNumber(round);

        if (round == maxRound) {
            // leaf node: kiểm tra 2 slot liền kề
            boolean slot1IsBye = slotStart < isByeSlot.length && isByeSlot[slotStart];
            boolean slot2IsBye = (slotStart + 1) < isByeSlot.length && isByeSlot[slotStart + 1];

            // match là bye nếu ít nhất một slot là bye (team vs bye không cần thi đấu)
            if (slot1IsBye || slot2IsBye) {
                node.setIsBye(true);
            }

            return node;
        }

        int mid = slotStart + (slotEnd - slotStart) / 2;
        node.setLeftChild(buildBracketTreeWithSlots(round + 1, maxRound, slotStart, mid, isByeSlot));
        node.setRightChild(buildBracketTreeWithSlots(round + 1, maxRound, mid, slotEnd, isByeSlot));

        return node;
    }

    /**
     * tạo seed order cho n teams (phải là lũy thừa của 2).
     * ví dụ: n=16 -> [1, 16, 8, 9, 4, 13, 5, 12, 2, 15, 7, 10, 3, 14, 6, 11]
     */
    public static List<Integer> generateSeedOrder(int n) {
        if (n == 1) {
            return Collections.singletonList(1);
        }

        List<Integer> half = generateSeedOrder(n / 2);
        List<Integer> result = new ArrayList<>(n);

        for (int s : half) {
            result.add(s);
            result.add(n + 1 - s);
        }

        return result;
    }
}
