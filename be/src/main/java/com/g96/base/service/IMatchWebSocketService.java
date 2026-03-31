package com.g96.base.service;

import java.util.List;

import com.g96.base.model.Match;

public interface IMatchWebSocketService {
    void broadcastMatchUpdate(Long tournamentId, Match match);

    void broadcastMatchUpdate(Long tournamentId, Match match, List<String> warnings, List<String> errors);
}
