package com.g96.base.service;

import java.util.List;

import com.g96.base.dto.SuggestInviteDTO;
import com.g96.base.model.RestResponse;

public interface ISuggestionService {
    RestResponse<List<SuggestInviteDTO>> getInvitees(Long teamId);
}