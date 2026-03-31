package com.g96.base.service;

import com.g96.base.dto.publicbracket.BracketPublishStatusDTO;
import com.g96.base.dto.publicbracket.PublicBracketTreeDTO;
import com.g96.base.dto.publicbracket.PublicBracketTreeNodeDTO;
import com.g96.base.dto.publicbracket.PublicScheduleDTO;

import java.util.List;

public interface IPublicBracketService {
    /**
     * Lấy trạng thái publish của bracket và schedule, kèm thông tin metadata cơ bản của giải đấu
     */
    BracketPublishStatusDTO getBracketPublishStatus(Long tournamentId);

    /**
     * Lấy cây nhánh đấu (bracket tree) của giải đấu đã publish
     * Chỉ gọi API này nếu isBracketPublished = true
     */
    PublicBracketTreeDTO getBracketTree(Long tournamentId);

    /**
     * Lấy lịch thi đấu của tất cả các match trong bracket đã publish
     * Chỉ gọi API này nếu isSchedulePublished = true
     */
    List<PublicScheduleDTO> getSchedules(Long tournamentId);

    /**
     * Lấy thông tin chi tiết của một match cụ thể
     */
    PublicBracketTreeNodeDTO getMatchDetails(Long tournamentId, Long matchId);
}

