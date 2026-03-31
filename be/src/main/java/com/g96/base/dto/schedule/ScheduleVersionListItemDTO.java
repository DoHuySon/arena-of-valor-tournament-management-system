package com.g96.base.dto.schedule;

import com.google.gson.annotations.SerializedName;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScheduleVersionListItemDTO {
    private Long id;
    private String version;
    private Long bracketId;
    @SerializedName("is_official")
    private boolean isOfficial;
}
