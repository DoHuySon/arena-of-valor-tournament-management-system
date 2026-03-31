package com.g96.base.service;

import java.util.List;

import com.g96.base.dto.schedule.ScheduleRuleConfigDTO;
import com.g96.base.dto.schedule.ScheduleVersionDetailDTO;
import com.g96.base.dto.schedule.ScheduleVersionListItemDTO;
import com.g96.base.model.Bracket;
import com.g96.base.model.ScheduleVersion;

public interface IScheduleService {

    List<ScheduleVersionListItemDTO> getScheduleVersions(Long tournamentId, Long bracketId);

    ScheduleVersionDetailDTO getScheduleVersionDetail(Long tournamentId, Long scheduleVersionId);

    ScheduleVersionDetailDTO updateScheduleVersion(Long tournamentId, Long scheduleVersionId,
            ScheduleVersionDetailDTO scheduleVersionDetail);

    ScheduleVersionDetailDTO previewScheduleWithConfig(Long tournamentId, Long bracketId,
            ScheduleRuleConfigDTO ruleConfig);

    ScheduleVersionDetailDTO createScheduleVersion(Long tournamentId, Long bracketId,
            ScheduleVersionDetailDTO scheduleVersionDetail);

    void publishSchedule(Long tournamentId, Long scheduleVersionId);

    void setCurrentScheduleVersion(Long tournamentId, Long scheduleVersionId);

    ScheduleVersion createDefaultScheduleVersion(Bracket bracket, String name);
}
