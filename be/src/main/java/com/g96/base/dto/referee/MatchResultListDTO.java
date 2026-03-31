package com.g96.base.dto.referee;

import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatchResultListDTO {
    private Long id;
    private Integer gameNumber;
    private String resultImageUrl;
    private List<String> resultImageUrls; // Support multiple images
    private String refereeNote;
    private LocalDateTime submittedAt;
}
