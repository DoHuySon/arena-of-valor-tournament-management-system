package com.g96.base.controller;

import com.g96.base.dto.BugReportDTO;
import com.g96.base.dto.SendEmailReportDTO;
import com.g96.base.service.IBugReportService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/report")
public class BugReportController {
    private final IBugReportService bugReportService;
    public BugReportController(IBugReportService bugReportService) {
        this.bugReportService = bugReportService;
    }
    @PostMapping
    public ResponseEntity<String> createBugReport(@RequestBody BugReportDTO bugReportDTO) {
        try {
            bugReportService.createBugReport(bugReportDTO);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body("Tạo báo cáo lỗi thành công");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Đã xảy ra lỗi khi tạo báo cáo");
        }
    }

    @GetMapping
    public ResponseEntity<?> getAllBugReports(
            @PageableDefault(size = 20) Pageable pageable) {
        try {
            Page<BugReportDTO> bugReports = bugReportService.getAllBugReports(pageable);
            return ResponseEntity.ok(bugReports);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Không có báo cáo nào");
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Đã xảy ra lỗi khi lấy danh sách báo cáo");
        }
    }
    @PostMapping("/send-email")
    public ResponseEntity<String> sendEmailToUser(@RequestBody SendEmailReportDTO sendEmailDTO) {
        try {
            bugReportService.sendEmailToUser(sendEmailDTO);
            return ResponseEntity.ok("Gửi email thành công");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Đã xảy ra lỗi khi gửi email: " + e.getMessage());
        }
    }
}
