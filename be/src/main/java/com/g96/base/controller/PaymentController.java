package com.g96.base.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.g96.base.config.VNPayConfiguration;
import com.g96.base.dto.IpnResponse;
import com.g96.base.enums.VNPayResponseCode;
import com.g96.base.model.RestResponse;
import com.g96.base.model.Transaction;
import com.g96.base.repository.TransactionRepository;
import com.g96.base.service.Impl.PaymentService;
import com.g96.base.service.Impl.VNPayService;

import jakarta.servlet.http.HttpServletRequest;
import vn.payos.PayOS;
import vn.payos.model.webhooks.WebhookData;

@RestController
public class PaymentController {

    private final VNPayService vnPayService;
    private final PaymentService paymentService;
    private final VNPayConfiguration vnpayConfiguration;
    private final TransactionRepository transactionRepository;
    private final PayOS payOS;

    public PaymentController(VNPayService vnPayService,
            PaymentService paymentService,
            VNPayConfiguration vnpayConfiguration,
            TransactionRepository transactionRepository,
            PayOS payOS) {
        this.vnPayService = vnPayService;
        this.paymentService = paymentService;
        this.vnpayConfiguration = vnpayConfiguration;
        this.payOS = payOS;
        this.transactionRepository = transactionRepository;
    }

    // Endpoint to create payment url
    @PostMapping("/payment/url")
    public ResponseEntity<RestResponse<String>> createPayment(HttpServletRequest request,
            @RequestParam long tournamentId,
            @RequestParam long teamId) {

        RestResponse<String> response = new RestResponse<>();
        try {
            var validationResult = paymentService.canCreatePayment(tournamentId, teamId);
            if (!validationResult.isValid()) {
                response.setCode(HttpStatus.BAD_REQUEST.value());
                response.setMessage(validationResult.getMessage());
                return ResponseEntity.badRequest().body(response);
            }
        } catch (Exception e) {
            e.printStackTrace();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }

        try {
            String paymentUrl = paymentService.createPayment(tournamentId, teamId);
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Payment URL created successfully.");
            response.setData(paymentUrl);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            e.printStackTrace();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage(e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    /**
     * Xử lý IPN từ VNPay
     *
     * @param vnp_Params các tham số từ VNPay gửi về
     * @return
     */
    @GetMapping("/vnpay-ipn")
    public ResponseEntity<IpnResponse> handleVNPayIpn(@RequestParam Map<String, String> vnp_Params,
            HttpServletRequest request) {

        IpnResponse response = new IpnResponse();
        if (!vnPayService.isValidPaymentResponse(vnp_Params)) {
            response.setRspCode(VNPayResponseCode.INVALID_SIGNATURE.getCode());
            response.setMessage(VNPayResponseCode.INVALID_SIGNATURE.getMessage());
        } else {
            try {
                String vnpTxnRef = vnp_Params.get(vnpayConfiguration.getVN_PAY_TXN_REF());
                Transaction transaction = transactionRepository.findByVnpTxnRef(vnpTxnRef);
                if (transaction == null) {
                    response.setRspCode(VNPayResponseCode.OTHER_ERROR.getCode());
                    response.setMessage(VNPayResponseCode.OTHER_ERROR.getMessage());
                    return ResponseEntity.ok(response);
                }
                switch (transaction.getTransactionType().toString()) {
                    case "PAYMENT":
                        // Handle payment
                        paymentService.handlePayment(vnp_Params, request);
                        response.setRspCode(VNPayResponseCode.SUCCESS.getCode());
                        response.setMessage(VNPayResponseCode.SUCCESS.getMessage());
                        break;
                    case "REFUND":
                        // Handle refund
                        paymentService.handleRefund(vnp_Params, request);
                        response.setRspCode(VNPayResponseCode.SUCCESS.getCode());
                        response.setMessage(VNPayResponseCode.SUCCESS.getMessage());
                        break;
                    default:
                        break;
                }
            } catch (Exception e) {
                response.setRspCode(VNPayResponseCode.OTHER_ERROR.getCode());
                response.setMessage(VNPayResponseCode.OTHER_ERROR.getMessage());
                e.printStackTrace();
            }
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/payos-webhook")
    public ResponseEntity<WebhookData> payosTransferHandler(@RequestBody Object body)
            throws JsonProcessingException, IllegalArgumentException {

        try {
            WebhookData data = payOS.webhooks().verify(body);
            paymentService.handlePayOSWebhook(data);
            System.out.println(data);
            return ResponseEntity.ok(data);
        } catch (Exception e) {
            e.printStackTrace();
            System.out.println("Error occurred when handling PayOS webhook: " + e.getMessage());
            return ResponseEntity.internalServerError().body(null);
        }
    }

    /**
     * Endpoint để cancel transaction khi user hủy thanh toán
     *
     * @param tournamentId
     * @param teamId
     * @return
     */
    @PostMapping("/payment/cancel")
    public ResponseEntity<RestResponse<Void>> cancelPaymentTransaction(
            @RequestParam long tournamentId,
            @RequestParam long teamId) {
        RestResponse<Void> response = new RestResponse<>();
        try {
            paymentService.cancelTransaction(tournamentId, teamId);
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Transaction cancelled successfully");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            e.printStackTrace();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error cancelling transaction: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

}
