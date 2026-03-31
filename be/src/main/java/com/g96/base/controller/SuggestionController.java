package com.g96.base.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.SuggestInviteDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.service.Impl.SuggestionService;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@RestController
@RequestMapping("/api/suggestions")
public class SuggestionController {
    private final SuggestionService suggestionService;

    public SuggestionController(SuggestionService suggestionService) {
        this.suggestionService = suggestionService;
    }

    @GetMapping("/invitees")
    public ResponseEntity<RestResponse<List<SuggestInviteDTO>>> getInvitees(
            @RequestParam(required = false) Long teamId) {
        RestResponse<List<SuggestInviteDTO>> response = suggestionService.getInvitees(teamId);
        return ResponseEntity.status(200).body(response);
    }

}
