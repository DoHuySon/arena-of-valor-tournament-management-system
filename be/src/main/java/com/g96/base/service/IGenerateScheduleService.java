package com.g96.base.service;

import com.g96.base.dto.schedule.ScheduleRuleConfigDTO;
import com.g96.base.dto.schedule.ScheduleVersionDetailDTO;

public interface IGenerateScheduleService {
    ScheduleVersionDetailDTO generatePreview(Long tournamentId, Long bracketId, ScheduleRuleConfigDTO ruleConfig);
}
