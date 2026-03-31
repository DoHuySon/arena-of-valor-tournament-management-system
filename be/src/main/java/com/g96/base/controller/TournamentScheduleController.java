package com.g96.base.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.schedule.ScheduleRuleConfigDTO;
import com.g96.base.dto.schedule.ScheduleVersionDetailDTO;
import com.g96.base.dto.schedule.ScheduleVersionListItemDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.service.IScheduleService;

@RestController
@RequestMapping("/api/tournaments")
public class TournamentScheduleController {

        private final IScheduleService scheduleService;

        public TournamentScheduleController(IScheduleService scheduleService) {
                this.scheduleService = scheduleService;
        }

        @GetMapping("/{tournamentId}/brackets/{bracketId}/schedule-versions")
        public ResponseEntity<RestResponse<List<ScheduleVersionListItemDTO>>> getScheduleVersions(
                        @PathVariable Long tournamentId,
                        @PathVariable Long bracketId) {
                try {
                        List<ScheduleVersionListItemDTO> scheduleVersions = scheduleService.getScheduleVersions(
                                        tournamentId,
                                        bracketId);
                        return ResponseEntity.ok(RestResponse.<List<ScheduleVersionListItemDTO>>builder()
                                        .code(200)
                                        .data(scheduleVersions)
                                        .message("Schedule versions retrieved successfully")
                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(RestResponse.<List<ScheduleVersionListItemDTO>>builder()
                                        .code(400)
                                        .message("Failed to retrieve schedule versions: " + e.getMessage())
                                        .build());
                }
        }

        @GetMapping("/{tournamentId}/schedules/{scheduleVersionId}")
        public ResponseEntity<RestResponse<ScheduleVersionDetailDTO>> getScheduleVersionDetail(
                        @PathVariable Long tournamentId,
                        @PathVariable Long scheduleVersionId) {
                try {
                        ScheduleVersionDetailDTO scheduleVersionDetail = scheduleService.getScheduleVersionDetail(
                                        tournamentId,
                                        scheduleVersionId);
                        return ResponseEntity.ok(RestResponse.<ScheduleVersionDetailDTO>builder()
                                        .code(200)
                                        .data(scheduleVersionDetail)
                                        .message("Schedule version retrieved successfully")
                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(RestResponse.<ScheduleVersionDetailDTO>builder()
                                        .code(400)
                                        .message("Failed to retrieve schedule version: " + e.getMessage())
                                        .build());
                }
        }

        @PutMapping("/{tournamentId}/schedules/{scheduleVersionId}")
        public ResponseEntity<RestResponse<ScheduleVersionDetailDTO>> updateScheduleVersion(
                        @PathVariable Long tournamentId,
                        @PathVariable Long scheduleVersionId,
                        @RequestBody ScheduleVersionDetailDTO scheduleVersionDetail) {
                try {
                        ScheduleVersionDetailDTO updatedScheduleVersion = scheduleService.updateScheduleVersion(
                                        tournamentId,
                                        scheduleVersionId, scheduleVersionDetail);
                        return ResponseEntity.ok(RestResponse.<ScheduleVersionDetailDTO>builder()
                                        .code(200)
                                        .data(updatedScheduleVersion)
                                        .message("Schedule version updated successfully")
                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(RestResponse.<ScheduleVersionDetailDTO>builder()
                                        .code(400)
                                        .message("Failed to update schedule version: " + e.getMessage())
                                        .build());
                }
        }

        @PostMapping("/{tournamentId}/brackets/{bracketId}/preview-schedule-with-config")
        public ResponseEntity<RestResponse<ScheduleVersionDetailDTO>> previewScheduleWithConfig(
                        @PathVariable Long tournamentId,
                        @PathVariable Long bracketId,
                        @RequestBody ScheduleRuleConfigDTO ruleConfig) {
                try {
                        ScheduleVersionDetailDTO previewSchedule = scheduleService.previewScheduleWithConfig(
                                        tournamentId,
                                        bracketId, ruleConfig);
                        return ResponseEntity.ok(RestResponse.<ScheduleVersionDetailDTO>builder()
                                        .code(200)
                                        .data(previewSchedule)
                                        .message("Schedule preview generated successfully")
                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(RestResponse.<ScheduleVersionDetailDTO>builder()
                                        .code(400)
                                        .message("Failed to generate schedule preview: " + e.getMessage())
                                        .build());
                }
        }

        @PostMapping("/{tournamentId}/brackets/{bracketId}/schedule-versions")
        public ResponseEntity<RestResponse<ScheduleVersionDetailDTO>> createScheduleVersion(
                        @PathVariable Long tournamentId,
                        @PathVariable Long bracketId,
                        @RequestBody ScheduleVersionDetailDTO scheduleVersionDetail) {
                try {
                        ScheduleVersionDetailDTO createdSchedule = scheduleService.createScheduleVersion(tournamentId,
                                        bracketId,
                                        scheduleVersionDetail);
                        return ResponseEntity.ok(RestResponse.<ScheduleVersionDetailDTO>builder()
                                        .code(200)
                                        .data(createdSchedule)
                                        .message("Schedule version created successfully")
                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(RestResponse.<ScheduleVersionDetailDTO>builder()
                                        .code(400)
                                        .message("Failed to create schedule version: " + e.getMessage())
                                        .build());
                }
        }

        @PostMapping("/{tournamentId}/schedules/{scheduleVersionId}/publish")
        public ResponseEntity<RestResponse<ScheduleVersionDetailDTO>> publishSchedule(
                        @PathVariable Long tournamentId,
                        @PathVariable Long scheduleVersionId) {
                try {
                        scheduleService.publishSchedule(tournamentId, scheduleVersionId);
                        ScheduleVersionDetailDTO detail = scheduleService.getScheduleVersionDetail(tournamentId,
                                        scheduleVersionId);
                        return ResponseEntity.ok(RestResponse.<ScheduleVersionDetailDTO>builder()
                                        .code(200)
                                        .data(detail)
                                        .message("Schedule published successfully")
                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<ScheduleVersionDetailDTO>builder()
                                                        .code(400)
                                                        .message("Failed to publish schedule: " + e.getMessage())
                                                        .build());
                }
        }

        @PutMapping("/{tournamentId}/schedules/{scheduleVersionId}/set-current")
        public ResponseEntity<RestResponse<Void>> setCurrentScheduleVersion(
                        @PathVariable Long tournamentId,
                        @PathVariable Long scheduleVersionId) {
                try {
                        scheduleService.setCurrentScheduleVersion(tournamentId, scheduleVersionId);
                        return ResponseEntity.ok(RestResponse.<Void>builder()
                                        .code(200)
                                        .message("Schedule version set as current successfully")
                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<Void>builder()
                                                        .code(400)
                                                        .message("Failed to set current schedule version: "
                                                                        + e.getMessage())
                                                        .build());
                }
        }

}
