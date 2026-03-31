package com.g96.base.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RosterMemberDTO {
    private Long id;
    private String name;
    private String avatar;
    private String role; // "Official" or "Reserve" or "Leader"
}
