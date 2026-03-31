package com.g96.base.service.Impl;

import java.util.Collections;
import java.util.List;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import com.g96.base.dto.GlobalMatchResultDTO;
import com.g96.base.dto.MatchResultDTO;
import com.g96.base.mapper.MatchMapper;
import com.g96.base.model.Match;
import com.g96.base.service.IMatchWebSocketService;
import com.g96.base.service.IPublicBracketWebSocketService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class MatchWebSocketService implements IMatchWebSocketService {

    private final SimpMessagingTemplate messagingTemplate;
    private final MatchMapper matchMapper;
    private final IPublicBracketWebSocketService publicBracketWebSocketService;

    @Override
    public void broadcastMatchUpdate(Long tournamentId, Match match) {
        broadcastMatchUpdate(tournamentId, match, Collections.emptyList(), Collections.emptyList());
    }

    @Override
    public void broadcastMatchUpdate(Long tournamentId, Match match, List<String> warnings, List<String> errors) {
        try {
            MatchResultDTO dto = matchMapper.toMatchResultDTO(match);
            dto.setWarnings(warnings != null ? warnings : Collections.emptyList());
            dto.setErrors(errors != null ? errors : Collections.emptyList());

            String destination = "/topic/matches/" + tournamentId;
            messagingTemplate.convertAndSend(destination, dto);
            log.info("Broadcasted match {} update to tournament {} with {} warnings and {} errors",
                    match.getId(), tournamentId, dto.getWarnings().size(), dto.getErrors().size());

            // Broadcast to global topic with tournament info
            GlobalMatchResultDTO globalDto = matchMapper.toGlobalMatchResultDTO(match);
            globalDto.setWarnings(warnings != null ? warnings : Collections.emptyList());
            globalDto.setErrors(errors != null ? errors : Collections.emptyList());
            broadcastMatchUpdateGlobal(globalDto);

            // Broadcast to public bracket topic (only if bracket is published)
            publicBracketWebSocketService.broadcastPublicMatchUpdate(tournamentId, match);
        } catch (Exception e) {
            log.error("Failed to broadcast match update", e);
        }
    }

    /**
     * Broadcast match update to global topic for pages displaying matches from
     * multiple tournaments
     */
    public void broadcastMatchUpdateGlobal(GlobalMatchResultDTO dto) {
        try {
            messagingTemplate.convertAndSend("/topic/matches/all", dto);
            log.info("Broadcasted match {} to global topic (tournament: {})", dto.getMatchId(), dto.getTournamentId());
        } catch (Exception e) {
            log.error("Failed to broadcast to global topic", e);
        }
    }
}
