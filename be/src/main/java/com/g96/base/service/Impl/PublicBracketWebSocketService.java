package com.g96.base.service.Impl;

import com.g96.base.dto.publicbracket.PublicBracketTreeNodeDTO;
import com.g96.base.dto.publicbracket.PublicTeamDTO;
import com.g96.base.dto.websocket.PublicMatchUpdateEventDTO;
import com.g96.base.model.Bracket;
import com.g96.base.model.Match;
import com.g96.base.model.MatchRelation;
import com.g96.base.repository.BracketRepository;
import com.g96.base.repository.MatchRelationRepository;
import com.g96.base.service.IPublicBracketWebSocketService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class PublicBracketWebSocketService implements IPublicBracketWebSocketService {

    private final SimpMessagingTemplate messagingTemplate;
    private final BracketRepository bracketRepository;
    private final MatchRelationRepository matchRelationRepository;

    @Override
    public void broadcastPublicMatchUpdate(Long tournamentId, Match match) {
        try {
            // Check if bracket is published
            Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
            if (bracket == null || 
                bracket.getIsBracketPublished() == null || 
                !bracket.getIsBracketPublished()) {
                // Bracket not published, skip broadcast
                return;
            }

            // Convert match to public DTO (without children)
            PublicBracketTreeNodeDTO matchDto = convertMatchToPublicNodeWithoutChildren(match);

            // Create event
            PublicMatchUpdateEventDTO event = PublicMatchUpdateEventDTO.builder()
                    .tournamentId(tournamentId)
                    .match(matchDto)
                    .build();

            // Broadcast to public topic
            String destination = "/topic/public/tournaments/" + tournamentId + "/matches";
            messagingTemplate.convertAndSend(destination, event);
            
            log.info("Broadcasted public match {} update to tournament {}", match.getId(), tournamentId);

            // If match is finished and has a parent, also broadcast parent update
            if (match.getStatus() == com.g96.base.enums.MatchStatus.finished) {
                broadcastParentMatchIfNeeded(tournamentId, match);
            }
        } catch (Exception e) {
            log.error("Failed to broadcast public match update - Tournament: {}, Match: {}", 
                    tournamentId, match != null ? match.getId() : "null", e);
        }
    }

    /**
     * Broadcast parent match update when a leaf match finishes
     * Only broadcasts if the match is a leaf (has no children)
     */
    private void broadcastParentMatchIfNeeded(Long tournamentId, Match match) {
        try {
            // Check if match is a leaf (has no children)
            List<MatchRelation> childRelations = matchRelationRepository.findByParentMatch_Id(match.getId());
            boolean isLeaf = childRelations.isEmpty();
            
            if (!isLeaf) {
                // Match has children, not a leaf, skip parent broadcast
                return;
            }
            
            // Find parent match through MatchRelation
            List<MatchRelation> parentRelations = matchRelationRepository.findByChildMatch_Id(match.getId());
            
            for (MatchRelation relation : parentRelations) {
                Match parentMatch = relation.getParentMatch();
                if (parentMatch != null) {
                    // Convert parent match to public DTO (without children)
                    PublicBracketTreeNodeDTO parentMatchDto = convertMatchToPublicNodeWithoutChildren(parentMatch);
                    
                    // Create event for parent
                    PublicMatchUpdateEventDTO parentEvent = PublicMatchUpdateEventDTO.builder()
                            .tournamentId(tournamentId)
                            .match(parentMatchDto)
                            .build();
                    
                    // Broadcast parent match update
                    String destination = "/topic/public/tournaments/" + tournamentId + "/matches";
                    messagingTemplate.convertAndSend(destination, parentEvent);
                    
                    log.info("Broadcasted public parent match {} update to tournament {} (child match {} finished)", 
                            parentMatch.getId(), tournamentId, match.getId());
                }
            }
        } catch (Exception e) {
            log.error("Failed to broadcast parent match update", e);
        }
    }

    /**
     * Convert Match to PublicBracketTreeNodeDTO without children
     * (leftChild and rightChild are not included in WebSocket updates)
     */
    private PublicBracketTreeNodeDTO convertMatchToPublicNodeWithoutChildren(Match match) {
        if (match == null) {
            return null;
        }

        PublicBracketTreeNodeDTO.PublicBracketTreeNodeDTOBuilder builder = PublicBracketTreeNodeDTO.builder()
                .id(match.getId())
                .roundNumber(match.getBracketRound().getRoundNumber())
                .isBye(match.isBye())
                .state(match.getStatus())
                .scoreA(match.getScoreTeamA())
                .scoreB(match.getScoreTeamB())
                .finishType(match.getFinishType())
                .leftChild(null)  // Explicitly set to null - not included in updates
                .rightChild(null); // Explicitly set to null - not included in updates

        // Convert teams
        if (match.getTeamA() != null) {
            builder.teamA(convertRegistrationToPublicTeam(match.getTeamA()));
        }

        if (match.getTeamB() != null) {
            builder.teamB(convertRegistrationToPublicTeam(match.getTeamB()));
        }

        if (match.getWinner() != null) {
            builder.winnerId(match.getWinner().getId());
        }

        return builder.build();
    }

    private PublicTeamDTO convertRegistrationToPublicTeam(com.g96.base.model.TournamentRegistration registration) {
        if (registration == null) {
            return null;
        }

        return PublicTeamDTO.builder()
                .id(registration.getId())
                .name(registration.getTeamName())
                .logoUrl(registration.getTeamLogoUrl())
                .build();
    }
}

