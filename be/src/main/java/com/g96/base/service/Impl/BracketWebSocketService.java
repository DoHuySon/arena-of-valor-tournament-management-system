package com.g96.base.service.Impl;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.ZoneId;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import com.g96.base.dto.websocket.BracketAutoPublishEventDTO;
import com.g96.base.dto.websocket.BracketLockedEventDTO;
import com.g96.base.dto.websocket.BracketMetadataUpdatedEventDTO;
import com.g96.base.dto.websocket.BracketPublishedEventDTO;
import com.g96.base.dto.websocket.ScheduleAutoPublishEventDTO;
import com.g96.base.dto.websocket.SchedulePublishedEventDTO;
import com.g96.base.model.Bracket;
import com.g96.base.model.User;
import com.g96.base.service.IBracketWebSocketService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class BracketWebSocketService implements IBracketWebSocketService {

    private final SimpMessagingTemplate messagingTemplate;

    @Override
    public void broadcastBracketAutoPublish(Long tournamentId, Bracket bracket, String status, String message) {
        try {
            OffsetDateTime publishedAt = bracket.getLastBracketAutoPublishAttemptAt() != null
                    ? bracket.getLastBracketAutoPublishAttemptAt().atOffset(ZoneOffset.of("+07:00"))
                            .withOffsetSameInstant(ZoneOffset.UTC)
                    : OffsetDateTime.now(ZoneId.of("UTC"));
            
            BracketAutoPublishEventDTO event = BracketAutoPublishEventDTO.builder()
                    .type("BRACKET_AUTO_PUBLISH")
                    .tournamentId(tournamentId)
                    .bracketId(bracket.getId())
                    .status(status)
                    .message(message != null ? message : (status.equals("SUCCESS") 
                            ? "Bracket đã được tự động công bố thành công" 
                            : "Bracket tự động công bố thất bại"))
                    .publishedAt(publishedAt)
                    .build();

            String destination = "/topic/brackets/" + tournamentId + "/auto-publish";
            messagingTemplate.convertAndSend(destination, event);
        } catch (Exception e) {
            log.error("Failed to broadcast bracket auto publish event - Tournament: {}, Bracket: {}", 
                    tournamentId, bracket.getId(), e);
        }
    }

    @Override
    public void broadcastScheduleAutoPublish(Long tournamentId, Bracket bracket, String status, String message) {
        try {
            OffsetDateTime publishedAt = bracket.getLastScheduleAutoPublishAttemptAt() != null
                    ? bracket.getLastScheduleAutoPublishAttemptAt().atOffset(ZoneOffset.of("+07:00"))
                            .withOffsetSameInstant(ZoneOffset.UTC)
                    : OffsetDateTime.now(ZoneId.of("UTC"));
            
            ScheduleAutoPublishEventDTO event = ScheduleAutoPublishEventDTO.builder()
                    .type("SCHEDULE_AUTO_PUBLISH")
                    .tournamentId(tournamentId)
                    .bracketId(bracket.getId())
                    .scheduleVersionId(bracket.getScheduleVersionId())
                    .status(status)
                    .message(message != null ? message : (status.equals("SUCCESS") 
                            ? "Lịch đấu đã được tự động công bố thành công" 
                            : "Lịch đấu tự động công bố thất bại"))
                    .publishedAt(publishedAt)
                    .build();

            String destination = "/topic/schedules/" + tournamentId + "/auto-publish";
            messagingTemplate.convertAndSend(destination, event);
        } catch (Exception e) {
            log.error("Failed to broadcast schedule auto publish event - Tournament: {}, Bracket: {}", 
                    tournamentId, bracket.getId(), e);
        }
    }

    @Override
    public void broadcastBracketLocked(Long tournamentId, Bracket bracket, User lockedBy) {
        try {
            BracketLockedEventDTO.UserInfo userInfo = BracketLockedEventDTO.UserInfo.builder()
                    .userId(lockedBy.getId())
                    .userName(lockedBy.getName())
                    .build();

            BracketLockedEventDTO event = BracketLockedEventDTO.builder()
                    .type("BRACKET_LOCKED")
                    .tournamentId(tournamentId)
                    .bracketId(bracket.getId())
                    .lockedBy(userInfo)
                    .lockedAt(bracket.getUpdatedAt() != null
                            ? bracket.getUpdatedAt().atOffset(ZoneOffset.of("+07:00"))
                            : OffsetDateTime.now())
                    .build();

            String destination = "/topic/brackets/" + tournamentId + "/locked";
            messagingTemplate.convertAndSend(destination, event);
        } catch (Exception e) {
            log.error("Failed to broadcast bracket locked event", e);
        }
    }

    @Override
    public void broadcastBracketPublished(Long tournamentId, Bracket bracket, Long versionId, User publishedBy) {
        try {
            BracketPublishedEventDTO.UserInfo userInfo = BracketPublishedEventDTO.UserInfo.builder()
                    .userId(publishedBy.getId())
                    .userName(publishedBy.getName())
                    .build();

            BracketPublishedEventDTO event = BracketPublishedEventDTO.builder()
                    .type("BRACKET_PUBLISHED")
                    .tournamentId(tournamentId)
                    .bracketId(bracket.getId())
                    .versionId(versionId)
                    .publishedBy(userInfo)
                    .publishedAt(bracket.getUpdatedAt() != null
                            ? bracket.getUpdatedAt().atOffset(ZoneOffset.of("+07:00"))
                            : OffsetDateTime.now())
                    .build();

            String destination = "/topic/brackets/" + tournamentId + "/published";
            messagingTemplate.convertAndSend(destination, event);
        } catch (Exception e) {
            log.error("Failed to broadcast bracket published event", e);
        }
    }

    @Override
    public void broadcastSchedulePublished(Long tournamentId, Bracket bracket, Long scheduleVersionId,
            User publishedBy) {
        try {
            SchedulePublishedEventDTO.UserInfo userInfo = SchedulePublishedEventDTO.UserInfo.builder()
                    .userId(publishedBy.getId())
                    .userName(publishedBy.getName())
                    .build();

            SchedulePublishedEventDTO event = SchedulePublishedEventDTO.builder()
                    .type("SCHEDULE_PUBLISHED")
                    .tournamentId(tournamentId)
                    .bracketId(bracket.getId())
                    .scheduleVersionId(scheduleVersionId)
                    .publishedBy(userInfo)
                    .publishedAt(bracket.getUpdatedAt() != null
                            ? bracket.getUpdatedAt().atOffset(ZoneOffset.of("+07:00"))
                            : OffsetDateTime.now())
                    .build();

            String destination = "/topic/schedules/" + tournamentId + "/published";
            messagingTemplate.convertAndSend(destination, event);
        } catch (Exception e) {
            log.error("Failed to broadcast schedule published event", e);
        }
    }

    @Override
    public void broadcastBracketMetadataUpdated(Long tournamentId, Bracket bracket) {
        try {
            BracketMetadataUpdatedEventDTO.BracketMetadata metadata = BracketMetadataUpdatedEventDTO.BracketMetadata
                    .builder()
                    .phase(bracket.getStatus() != null ? bracket.getStatus().toString() : null)
                    .currentVersionId(bracket.getBracketVersionId())
                    .currentScheduleVersionId(bracket.getScheduleVersionId())
                    .isBracketPublished(bracket.getIsBracketPublished())
                    .isSchedulePublished(bracket.getIsSchedulePublished())
                    .bracketAutoPublishAt(bracket.getBracketAutoPublishAt() != null
                            ? bracket.getBracketAutoPublishAt().atOffset(ZoneOffset.of("+07:00"))
                            : null)
                    .scheduleAutoPublishAt(bracket.getScheduleAutoPublishAt() != null
                            ? bracket.getScheduleAutoPublishAt().atOffset(ZoneOffset.of("+07:00"))
                            : null)
                    .build();

            BracketMetadataUpdatedEventDTO event = BracketMetadataUpdatedEventDTO.builder()
                    .type("BRACKET_METADATA_UPDATED")
                    .tournamentId(tournamentId)
                    .bracketId(bracket.getId())
                    .metadata(metadata)
                    .updatedAt(bracket.getUpdatedAt() != null
                            ? bracket.getUpdatedAt().atOffset(ZoneOffset.of("+07:00"))
                            : OffsetDateTime.now())
                    .build();

            String destination = "/topic/brackets/" + tournamentId + "/metadata-updated";
            messagingTemplate.convertAndSend(destination, event);
        } catch (Exception e) {
            log.error("Failed to broadcast bracket metadata updated event", e);
        }
    }
}

