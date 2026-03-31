package com.g96.base.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MyTeamListDTO {
    private Long id;
    private String teamName;
    private String teamLogo;
    private String role; // Role của user hiện tại trong team này
    private List<MyTeamMemberDTO> members;
    private String teamStatus;
    private int memberCount;
}