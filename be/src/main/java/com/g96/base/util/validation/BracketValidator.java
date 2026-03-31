package com.g96.base.util.validation;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.g96.base.enums.ChildPosition;
import com.g96.base.enums.MatchStatus;
import com.g96.base.model.BracketRound;
import com.g96.base.model.BracketVersion;
import com.g96.base.model.Match;
import com.g96.base.model.MatchRelation;
import com.g96.base.repository.BracketRoundRepository;
import com.g96.base.repository.MatchRelationRepository;
import com.g96.base.repository.MatchRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class BracketValidator {

        private final MatchRepository matchRepository;
        private final MatchRelationRepository matchRelationRepository;
        private final BracketRoundRepository bracketRoundRepository;

        /**
         * Validate cấu trúc bracket để đảm bảo tất cả matches có cấu trúc hợp lệ
         * trước khi publish
         */
        public void validateBracketStructure(BracketVersion bracketVersion) {
                // Lấy tất cả matches của bracket version
                List<Match> allMatches = matchRepository
                                .findByBracketRound_BracketVersion_Id(bracketVersion.getId());

                if (allMatches == null || allMatches.isEmpty()) {
                        throw new IllegalStateException("Bracket version không có matches nào");
                }

                // Tìm root match (match trong round 1, không có parent)
                List<BracketRound> rounds = bracketRoundRepository
                                .findByBracketVersion_IdOrderByRoundNumberAsc(bracketVersion.getId());
                if (rounds.isEmpty()) {
                        throw new IllegalStateException("Bracket version không có rounds");
                }

                BracketRound firstRound = rounds.get(0);
                List<Match> rootMatches = matchRepository.findByBracketRound_Id(firstRound.getId());
                if (rootMatches.isEmpty()) {
                        throw new IllegalStateException("Round đầu tiên không có matches");
                }

                // Root match là match duy nhất trong round 1
                Match rootMatch = rootMatches.get(0);

                // Tạo map để dễ truy cập
                Map<Long, Match> matchMap = new HashMap<>();
                for (Match match : allMatches) {
                        matchMap.put(match.getId(), match);
                }

                // Traverse và validate từ root
                validateMatchStructure(rootMatch, matchMap);
        }

        /**
         * Validate một match và các children của nó (recursive)
         */
        private void validateMatchStructure(Match match, Map<Long, Match> matchMap) {
                if (match == null) {
                        return;
                }

                // Lấy children matches
                List<MatchRelation> childRelations = matchRelationRepository
                                .findByParentMatch_Id(match.getId());
                Match leftChild = null;
                Match rightChild = null;

                for (MatchRelation relation : childRelations) {
                        if (relation.getChildPosition() == ChildPosition.LEFT) {
                                leftChild = relation.getChildMatch();
                        } else if (relation.getChildPosition() == ChildPosition.RIGHT) {
                                rightChild = relation.getChildMatch();
                        }
                }

                boolean isLeaf = (leftChild == null && rightChild == null);

                // Validation rules

                // Rule 1: Match leaf không có đội nào
                if (isLeaf && match.getTeamA() == null && match.getTeamB() == null) {
                        throw new IllegalStateException(
                                        String.format("Trận %d: Match không có đội nào", match.getId()));
                }

                // Rule 2: Match leaf chỉ có 1 đội (và không phải bye match)
                if (isLeaf && !match.isBye()) {
                        boolean hasTeamA = match.getTeamA() != null;
                        boolean hasTeamB = match.getTeamB() != null;
                        if (hasTeamA && !hasTeamB) {
                                throw new IllegalStateException(
                                                String.format("Trận %d: Match không thể diễn ra với chỉ 1 đội",
                                                                match.getId()));
                        }
                        if (!hasTeamA && hasTeamB) {
                                throw new IllegalStateException(
                                                String.format("Trận %d: Match không thể diễn ra với chỉ 1 đội",
                                                                match.getId()));
                        }
                }

                // Rule 3: Match có 2 đội giống nhau
                if (match.getTeamA() != null && match.getTeamB() != null
                                && match.getTeamA().getId().equals(match.getTeamB().getId())) {
                        throw new IllegalStateException(
                                        String.format("Trận %d: Hai đội giống nhau", match.getId()));
                }

                // Rule 4: Match có 2 children đều là bye nhưng thiếu team
                if (leftChild != null && rightChild != null && leftChild.isBye() && rightChild.isBye()) {
                        if (match.getTeamA() == null || match.getTeamB() == null) {
                                throw new IllegalStateException(
                                                String.format("Trận %d: Cả 2 match con đều là bye, cần có đủ 2 đội",
                                                                match.getId()));
                        }
                }

                // Rule 5: Match có 1 child là bye nhưng thiếu team tương ứng
                if (leftChild != null && leftChild.isBye() && match.getTeamA() == null) {
                        throw new IllegalStateException(
                                        String.format("Trận %d: Match con trái là bye, cần có đội ở vị trí A",
                                                        match.getId()));
                }
                if (rightChild != null && rightChild.isBye() && match.getTeamB() == null) {
                        throw new IllegalStateException(
                                        String.format("Trận %d: Match con phải là bye, cần có đội ở vị trí B",
                                                        match.getId()));
                }

                // Rule 6: Match có con đã hoàn thành nhưng vẫn thiếu team
                if (leftChild != null && leftChild.getStatus() == MatchStatus.finished) {
                        if (leftChild.getWinner() == null) {
                                throw new IllegalStateException(
                                                String.format("Trận %d: Match con trái đã hoàn thành nhưng không có winner",
                                                                match.getId()));
                        }
                        if (match.getTeamA() == null) {
                                throw new IllegalStateException(
                                                String.format("Trận %d: Trận con trái đã hoàn thành nhưng vẫn thiếu đội",
                                                                match.getId()));
                        }
                }
                if (rightChild != null && rightChild.getStatus() == MatchStatus.finished) {
                        if (rightChild.getWinner() == null) {
                                throw new IllegalStateException(
                                                String.format("Trận %d: Match con phải đã hoàn thành nhưng không có winner",
                                                                match.getId()));
                        }
                        if (match.getTeamB() == null) {
                                throw new IllegalStateException(
                                                String.format("Trận %d: Trận con phải đã hoàn thành nhưng vẫn thiếu đội",
                                                                match.getId()));
                        }
                }

                // Recursively validate children
                if (leftChild != null) {
                        validateMatchStructure(leftChild, matchMap);
                }
                if (rightChild != null) {
                        validateMatchStructure(rightChild, matchMap);
                }
        }
}
