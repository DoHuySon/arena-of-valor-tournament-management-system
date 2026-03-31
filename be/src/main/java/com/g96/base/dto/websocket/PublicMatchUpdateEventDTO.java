package com.g96.base.dto.websocket;

import com.g96.base.dto.publicbracket.PublicBracketTreeNodeDTO;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublicMatchUpdateEventDTO {
    private Long tournamentId;
    private PublicBracketTreeNodeDTO match;
}

