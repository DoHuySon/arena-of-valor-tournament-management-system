package com.g96.base.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.AdminTransactionDTO;
import com.g96.base.dto.UserTransactionDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.model.Transaction.TransactionStatus;
import com.g96.base.model.Transaction.TransactionType;
import com.g96.base.service.Impl.TransactionService;

@RequestMapping("/api/transactions")
@RestController
public class TransactionController {
        private final TransactionService transactionService;

        public TransactionController(TransactionService transactionService) {
                this.transactionService = transactionService;
        }

        // Lấy lịch sử giao dịch của user qua team.createdBy (hỗ trợ paging + filter)
        @GetMapping("/user/{userId}")
        public ResponseEntity<RestResponse<?>> getUserTransactions(
                        @PathVariable("userId") Long userId,
                        @RequestParam(value = "page", defaultValue = "0") int page,
                        @RequestParam(value = "size", defaultValue = "10") int size,
                        @RequestParam(value = "type", required = false) TransactionType type,
                        @RequestParam(value = "status", required = false) TransactionStatus status,
                        @RequestParam(value = "from", required = false) String fromIso,
                        @RequestParam(value = "to", required = false) String toIso) {

                Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size));
                java.time.LocalDateTime from = fromIso != null && !fromIso.isBlank()
                                ? java.time.LocalDateTime.parse(fromIso)
                                : null;
                java.time.LocalDateTime to = toIso != null && !toIso.isBlank()
                                ? java.time.LocalDateTime.parse(toIso)
                                : null;

                Page<UserTransactionDTO> data = transactionService.getUserTransactions(userId, type, status, from, to,
                                pageable);

                var paged = new com.g96.base.dto.PagedResponseDTO<>(data);
                RestResponse<com.g96.base.dto.PagedResponseDTO<UserTransactionDTO>> response = RestResponse.<com.g96.base.dto.PagedResponseDTO<UserTransactionDTO>>builder()
                                .code(200)
                                .message("OK")
                                .data(paged)
                                .build();
                return ResponseEntity.ok(response);
        }

        // Lấy tất cả giao dịch cho admin (hỗ trợ search + filter + paging)
        @GetMapping("/admin")
        public ResponseEntity<RestResponse<?>> getAllTransactionsForAdmin(
                        @RequestParam(value = "page", defaultValue = "0") int page,
                        @RequestParam(value = "size", defaultValue = "10") int size,
                        @RequestParam(value = "search", required = false) String searchQuery,
                        @RequestParam(value = "type", required = false) TransactionType type,
                        @RequestParam(value = "status", required = false) TransactionStatus status,
                        @RequestParam(value = "from", required = false) String fromIso,
                        @RequestParam(value = "to", required = false) String toIso) {

                Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size));
                java.time.LocalDateTime from = fromIso != null && !fromIso.isBlank()
                                ? java.time.LocalDateTime.parse(fromIso)
                                : null;
                java.time.LocalDateTime to = toIso != null && !toIso.isBlank()
                                ? java.time.LocalDateTime.parse(toIso)
                                : null;

                Page<AdminTransactionDTO> data = transactionService.getAllTransactionsForAdmin(
                                searchQuery, type, status, from, to, pageable);

                var paged = new com.g96.base.dto.PagedResponseDTO<>(data);
                RestResponse<com.g96.base.dto.PagedResponseDTO<AdminTransactionDTO>> response = RestResponse.<com.g96.base.dto.PagedResponseDTO<AdminTransactionDTO>>builder()
                                .code(200)
                                .message("OK")
                                .data(paged)
                                .build();
                return ResponseEntity.ok(response);
        }
}
