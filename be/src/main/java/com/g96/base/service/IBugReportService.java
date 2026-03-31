package com.g96.base.service;

import com.g96.base.dto.BugReportDTO;
import com.g96.base.dto.SendEmailReportDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface IBugReportService {
    void createBugReport(BugReportDTO bugReportDTO);
    Page<BugReportDTO> getAllBugReports(Pageable pageable);
    void sendEmailToUser(SendEmailReportDTO sendEmailReportDTO);
}
