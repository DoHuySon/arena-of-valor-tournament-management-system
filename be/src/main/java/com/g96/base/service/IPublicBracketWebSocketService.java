package com.g96.base.service;

import com.g96.base.model.Match;

public interface IPublicBracketWebSocketService {
    /**
     * Broadcast match update to public topic
     * Only broadcasts if bracket is published
     * 
     * @param tournamentId Tournament ID
     * @param match Match to broadcast
     */
    void broadcastPublicMatchUpdate(Long tournamentId, Match match);
}

