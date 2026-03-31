package com.g96.base.service;

import com.g96.base.model.Bracket;
import com.g96.base.model.User;

public interface IBracketWebSocketService {
    void broadcastBracketAutoPublish(Long tournamentId, Bracket bracket, String status, String message);

    void broadcastScheduleAutoPublish(Long tournamentId, Bracket bracket, String status, String message);

    void broadcastBracketLocked(Long tournamentId, Bracket bracket, User lockedBy);

    void broadcastBracketPublished(Long tournamentId, Bracket bracket, Long versionId, User publishedBy);

    void broadcastSchedulePublished(Long tournamentId, Bracket bracket, Long scheduleVersionId, User publishedBy);

    void broadcastBracketMetadataUpdated(Long tournamentId, Bracket bracket);
}

