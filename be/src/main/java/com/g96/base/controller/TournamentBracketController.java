package com.g96.base.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.bracket.AutoPublishConfigDTO;
import com.g96.base.dto.bracket.BracketConfig;
import com.g96.base.dto.bracket.BracketPreviewResponseDTO;
import com.g96.base.dto.bracket.BracketResponseDTO;
import com.g96.base.dto.bracket.BracketVersionDTO;
import com.g96.base.dto.bracket.BracketVersionListDTO;
import com.g96.base.dto.bracket.BracketVersionSaveResponseDTO;
import com.g96.base.dto.bracket.TeamNodeDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.service.IBracketService;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

@RestController
@RequestMapping("/api/tournaments/brackets")
public class TournamentBracketController {

        private final IBracketService bracketService;

        public TournamentBracketController(IBracketService bracketService) {
                this.bracketService = bracketService;
        }

        @GetMapping("/{tournamentId}/teams") // done
        public ResponseEntity<RestResponse<List<TeamNodeDTO>>> getTeams(@PathVariable Long tournamentId) {
                try {
                        List<TeamNodeDTO> teams = bracketService.getRegistrationTeamsForTournament(tournamentId);
                        return ResponseEntity.ok(
                                        RestResponse.<List<TeamNodeDTO>>builder()
                                                        .code(200)
                                                        .data(teams)
                                                        .message("Seed teams retrieved successfully")
                                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<List<TeamNodeDTO>>builder()
                                                        .code(400)
                                                        .message("Failed to retrieve seed teams: " + e.getMessage())
                                                        .build());
                }
        }

        @GetMapping("/{tournamentId}") // done
        public ResponseEntity<RestResponse<BracketResponseDTO>> getTournamentBracket(
                        @PathVariable Long tournamentId) {
                try {
                        BracketResponseDTO tournamentBracket = bracketService.getTournamentBracket(tournamentId);

                        return ResponseEntity.ok(
                                        RestResponse.<BracketResponseDTO>builder()
                                                        .code(200)
                                                        .data(tournamentBracket)
                                                        .message("Tournament bracket retrieved successfully")
                                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<BracketResponseDTO>builder()
                                                        .code(400)
                                                        .message("Failed to retrieve tournament bracket: "
                                                                        + e.getMessage())
                                                        .build());
                }
        }

        @GetMapping("/{tournamentId}/versions")
        public ResponseEntity<RestResponse<List<BracketVersionListDTO>>> getBracketVersions(
                        @PathVariable Long tournamentId) {
                try {
                        List<BracketVersionListDTO> versions = bracketService.getBracketVersions(tournamentId);

                        return ResponseEntity.ok(
                                        RestResponse.<List<BracketVersionListDTO>>builder()
                                                        .code(200)
                                                        .data(versions)
                                                        .message("Bracket versions retrieved successfully")
                                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<List<BracketVersionListDTO>>builder()
                                                        .code(400)
                                                        .message("Failed to retrieve bracket versions: "
                                                                        + e.getMessage())
                                                        .build());
                }
        }

        @GetMapping("/{tournamentId}/versions/{versionId}")
        public ResponseEntity<RestResponse<BracketVersionDTO>> getBracketByVersion(
                        @PathVariable Long tournamentId,
                        @PathVariable Long versionId) {
                try {
                        BracketVersionDTO bracketByVersion = bracketService.getBracketByVersion(tournamentId,
                                        versionId);

                        return ResponseEntity.ok(
                                        RestResponse.<BracketVersionDTO>builder()
                                                        .code(200)
                                                        .data(bracketByVersion)
                                                        .message("Bracket by version retrieved successfully")
                                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<BracketVersionDTO>builder()
                                                        .code(400)
                                                        .message("Failed to retrieve bracket by version: "
                                                                        + e.getMessage())
                                                        .build());
                }
        }

        @PostMapping("/{tournamentId}/preview-with-config")
        public ResponseEntity<RestResponse<BracketPreviewResponseDTO>> previewBracketWithConfig(
                        @PathVariable Long tournamentId,
                        @RequestParam Long versionId,
                        @RequestBody BracketConfig config) {
                try {
                        BracketPreviewResponseDTO preview = bracketService.previewBracketWithConfig(tournamentId,
                                        versionId, config);

                        return ResponseEntity.ok(
                                        RestResponse.<BracketPreviewResponseDTO>builder()
                                                        .code(200)
                                                        .data(preview)
                                                        .message("Preview bracket with config generated successfully")
                                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<BracketPreviewResponseDTO>builder()
                                                        .code(400)
                                                        .message("Failed to generate preview bracket: "
                                                                        + e.getMessage())
                                                        .build());
                }
        }

        @PostMapping("/{tournamentId}/versions")
        public ResponseEntity<RestResponse<BracketVersionSaveResponseDTO>> saveBracketVersion(
                        @PathVariable Long tournamentId,
                        @RequestBody BracketVersionDTO bracketVersionDto) {
                try {
                        BracketVersionSaveResponseDTO savedBracketVersion = bracketService.saveBracketVersion(
                                        tournamentId,
                                        bracketVersionDto);

                        return ResponseEntity.ok(
                                        RestResponse.<BracketVersionSaveResponseDTO>builder()
                                                        .code(200)
                                                        .data(savedBracketVersion)
                                                        .message("Bracket version saved successfully")
                                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<BracketVersionSaveResponseDTO>builder()
                                                        .code(400)
                                                        .message("Failed to save bracket version: " + e.getMessage())
                                                        .build());
                }
        }

        @PutMapping("/{tournamentId}/versions/{versionId}")
        public ResponseEntity<RestResponse<BracketVersionSaveResponseDTO>> updateBracketVersion(
                        @PathVariable Long tournamentId,
                        @PathVariable Long versionId,
                        @RequestBody BracketVersionDTO bracketVersionDto) {
                try {
                        BracketVersionSaveResponseDTO updatedBracketVersion = bracketService.updateBracketVersion(
                                        tournamentId, versionId, bracketVersionDto);

                        return ResponseEntity.ok(
                                        RestResponse.<BracketVersionSaveResponseDTO>builder()
                                                        .code(200)
                                                        .data(updatedBracketVersion)
                                                        .message("Bracket version updated successfully")
                                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<BracketVersionSaveResponseDTO>builder()
                                                        .code(400)
                                                        .message("Failed to update bracket version: " + e.getMessage())
                                                        .build());
                }
        }

        @PostMapping("/{tournamentId}/{versionId}/lock")
        public ResponseEntity<RestResponse<Void>> lockBracketVersion(
                        @PathVariable Long tournamentId,
                        @PathVariable Long versionId) {
                try {
                        bracketService.lockBracketVersion(tournamentId, versionId);

                        return ResponseEntity.ok(
                                        RestResponse.<Void>builder()
                                                        .code(204)
                                                        .message("Bracket version locked successfully")
                                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<Void>builder()
                                                        .code(400)
                                                        .message("Failed to lock bracket version: " + e.getMessage())
                                                        .build());
                }
        }

        @PostMapping("/{tournamentId}/publish")
        public ResponseEntity<RestResponse<Void>> publishBracket(
                        @PathVariable Long tournamentId,
                        @RequestParam Long bracketVersionId) {
                try {
                        bracketService.publishBracket(tournamentId, bracketVersionId);

                        return ResponseEntity.ok(
                                        RestResponse.<Void>builder()
                                                        .code(200)
                                                        .message("Bracket published successfully")
                                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<Void>builder()
                                                        .code(400)
                                                        .message("Failed to publish bracket: " + e.getMessage())
                                                        .build());
                }
        }

        @PutMapping("/{tournamentId}/versions/{bracketVersionId}/set-current")
        public ResponseEntity<RestResponse<Void>> setCurrentBracketVersion(
                        @PathVariable Long tournamentId,
                        @PathVariable Long bracketVersionId) {
                try {
                        bracketService.setCurrentBracketVersion(tournamentId, bracketVersionId);

                        return ResponseEntity.ok(
                                        RestResponse.<Void>builder()
                                                        .code(200)
                                                        .message("Bracket version set as current successfully")
                                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<Void>builder()
                                                        .code(400)
                                                        .message("Failed to set current bracket version: " + e.getMessage())
                                                        .build());
                }
        }

        @PutMapping("/{tournamentId}/auto-publish")
        public ResponseEntity<RestResponse<BracketResponseDTO>> updateAutoPublishSettings(
                        @PathVariable Long tournamentId,
                        @RequestBody AutoPublishConfigDTO config) {
                try {
                        BracketResponseDTO responseDTO = bracketService.updateAutoPublishSettings(tournamentId, config);
                        return ResponseEntity.ok(
                                        RestResponse.<BracketResponseDTO>builder()
                                                        .code(200)
                                                        .data(responseDTO)
                                                        .message("Auto publish settings updated successfully")
                                                        .build());
                } catch (Exception e) {
                        return ResponseEntity.badRequest().body(
                                        RestResponse.<BracketResponseDTO>builder()
                                                        .code(400)
                                                        .message("Failed to update auto publish settings: "
                                                                        + e.getMessage())
                                                        .build());
                }
        }

}