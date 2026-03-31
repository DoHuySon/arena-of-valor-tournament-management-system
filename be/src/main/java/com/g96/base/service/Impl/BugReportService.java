package com.g96.base.service.Impl;

import com.g96.base.dto.BugReportDTO;
import com.g96.base.dto.SendEmailReportDTO;
import com.g96.base.model.BugReport;
import com.g96.base.model.User;
import com.g96.base.repository.BugReportRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IBugReportService;
import com.g96.base.service.IMailService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class BugReportService implements IBugReportService {
    private final UserRepository userRepository;
    private final BugReportRepository bugReportRepository;
    private final IMailService mailService;
    public BugReportService(UserRepository userRepository, BugReportRepository bugReportRepository, IMailService mailService) {
        this.userRepository = userRepository;
        this.bugReportRepository = bugReportRepository;
        this.mailService = mailService;
    }
    public void createBugReport(BugReportDTO bugReportDTO) {
        BugReport bugReport = new BugReport();
        bugReport.setTitle(bugReportDTO.getTitle());
        bugReport.setContent(bugReportDTO.getContent());
        bugReport.setImageUrl(bugReportDTO.getImageUrl());
        bugReport.setCreatedAt(LocalDateTime.now());
        bugReport.setIsResponded(false);
        User createdBy = userRepository.findById(bugReportDTO.getCreatedBy())
                .orElseThrow(() -> new IllegalArgumentException("Không xác thực được tài khoản"));
        bugReport.setCreatedBy(createdBy);
        bugReportRepository.save(bugReport);
    }
    private BugReportDTO convertToDTO(BugReport bugReport) {
        return BugReportDTO.builder()
                .id(bugReport.getId())
                .title(bugReport.getTitle())
                .content(bugReport.getContent())
                .imageUrl(bugReport.getImageUrl())
                .createdAt(bugReport.getCreatedAt())
                .createdBy(bugReport.getCreatedBy().getId())
                .isResponded(bugReport.getIsResponded())
                .respondedAt(bugReport.getRespondedAt())
                .responseContent(bugReport.getResponseContent())
                .build();
    }
    public Page<BugReportDTO> getAllBugReports(Pageable pageable) {
        Page<BugReport> bugReports = bugReportRepository.findAll(pageable);
        if (bugReports.isEmpty()) {
            throw new RuntimeException("Không có yêu cầu hỗ trợ nào");
        }
        return bugReports.map(this::convertToDTO);
    }
    public void sendEmailToUser(SendEmailReportDTO sendEmailReportDTO) {
        User user = userRepository.findById(sendEmailReportDTO.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng phù hợp. " + sendEmailReportDTO.getUserId()));

        if (sendEmailReportDTO.getBugReportId() != null) {
            BugReport bugReport = bugReportRepository.findById(sendEmailReportDTO.getBugReportId())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy hỗ trợ"));

            bugReport.setIsResponded(true);
            bugReport.setResponseContent(sendEmailReportDTO.getContent());
            bugReport.setRespondedAt(LocalDateTime.now());
            bugReportRepository.save(bugReport);
        }
        String subject = sendEmailReportDTO.getSubject();
        if (subject == null || subject.trim().isEmpty()) {
            subject = "Thông báo từ hệ thống";
        }


        mailService.sendSimpleEmail(
                new String[] { user.getEmail() },
                subject,
                sendEmailReportDTO.getContent()
        );
    }
}
