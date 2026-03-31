package com.g96.base.service.Impl;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.g96.base.config.VNPayConfiguration;

import jakarta.servlet.http.HttpServletRequest;

@Service
public class VNPayService {
    private static final Logger log = LoggerFactory.getLogger(VNPayService.class);
    private final VNPayConfiguration configuration;

    public VNPayService(VNPayConfiguration configuration) {
        this.configuration = configuration;
    }

    public String createPaymentToken(HttpServletRequest request, long amount, String vnp_TxnRef, int expiryMinutes) {
        String paymentUrl = createPaymentUrl(request, amount, vnp_TxnRef, expiryMinutes);
        int queryIndex = paymentUrl.indexOf('?');
        if (queryIndex != -1 && queryIndex < paymentUrl.length() - 1) {
            return paymentUrl.substring(queryIndex + 1); // Trả về toàn bộ query string
        } else {
            log.error("Query string not found in payment URL");
            return null;
        }
    }

    public String toPaymentToken(String paymentUrl) {
        int queryIndex = paymentUrl.indexOf('?');
        if (queryIndex != -1 && queryIndex < paymentUrl.length() - 1) {
            return paymentUrl.substring(queryIndex + 1); // Trả về toàn bộ query string
        } else {
            log.error("Query string not found in payment URL");
            return null;
        }
    }

    public boolean isValidPaymentResponse(Map<String, String> vnp_Params) {
        String vnp_HashSecret = configuration.getHashSecret();
        // Lấy giá trị của vnp_SecureHash
        String vnp_SecureHash = vnp_Params.remove("vnp_SecureHash");

        // Sắp xếp tham số theo alpha
        java.util.List<String> fieldNames = new java.util.ArrayList<>(vnp_Params.keySet());
        java.util.Collections.sort(fieldNames);

        // Tạo chuỗi hash data
        StringBuilder hashData = new StringBuilder();
        for (int i = 0; i < fieldNames.size(); i++) {
            String fieldName = fieldNames.get(i);
            String fieldValue = vnp_Params.get(fieldName);
            if (fieldValue != null && fieldValue.length() > 0) {
                // Encode fieldValue
                String encodedFieldValue = java.net.URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII);

                // Build hash data
                hashData.append(fieldName).append("=").append(encodedFieldValue);

                if (i < fieldNames.size() - 1) {
                    hashData.append('&');
                }
            }
        }

        // Ký SHA512
        String secureHash = VNPayConfiguration.hmacSHA512(vnp_HashSecret, hashData.toString());

        // So sánh với vnp_SecureHash từ request
        return secureHash.equals(vnp_SecureHash);
    }

    public boolean isValidPaymentResponse(HttpServletRequest request) {
        String vnp_HashSecret = configuration.getHashSecret();

        // Lấy tất cả tham số từ request
        java.util.Map<String, String> vnp_Params = new java.util.HashMap<>();
        java.util.Enumeration<String> parameterNames = request.getParameterNames();
        while (parameterNames.hasMoreElements()) {
            String paramName = parameterNames.nextElement();
            if (paramName.startsWith("vnp_")) {
                vnp_Params.put(paramName, request.getParameter(paramName));
            }
        }

        // Lấy giá trị của vnp_SecureHash
        String vnp_SecureHash = vnp_Params.remove("vnp_SecureHash");

        // Sắp xếp tham số theo alpha
        java.util.List<String> fieldNames = new java.util.ArrayList<>(vnp_Params.keySet());
        java.util.Collections.sort(fieldNames);

        // Tạo chuỗi hash data
        StringBuilder hashData = new StringBuilder();
        for (int i = 0; i < fieldNames.size(); i++) {
            String fieldName = fieldNames.get(i);
            String fieldValue = vnp_Params.get(fieldName);
            if (fieldValue != null && fieldValue.length() > 0) {
                // Encode fieldValue
                String encodedFieldValue = java.net.URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII);

                // Build hash data
                hashData.append(fieldName).append("=").append(encodedFieldValue);

                if (i < fieldNames.size() - 1) {
                    hashData.append('&');
                }
            }
        }

        // Ký SHA512
        String secureHash = VNPayConfiguration.hmacSHA512(vnp_HashSecret, hashData.toString());

        // So sánh với vnp_SecureHash từ request
        return secureHash.equals(vnp_SecureHash);
    }

    public String createPaymentUrl(HttpServletRequest request, long amount, String vnp_TxnRef, int expiryMinutes) {
        String vnp_Version = "2.1.0";
        String vnp_Command = "pay";
        String orderType = "other";
        long amountInVND = amount * 100L; // VNPAY yêu cầu số tiền phải nhân với 100
        String vnp_IpAddr = VNPayConfiguration.getIpAddress(request);
        String vnp_TmnCode = configuration.getTmnCode();
        String vnp_ReturnUrl = configuration.getReturnUrl();
        String vnp_Url = configuration.getUrl();
        String vnp_HashSecret = configuration.getHashSecret();
        String vnp_Locale = "vn";
        String vnp_CurrCode = "VND";
        String vnp_OrderInfo = "Thanh toan dang ky giai dau";

        java.util.Calendar cld = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("Etc/GMT+7"));
        String vnp_CreateDate = new java.text.SimpleDateFormat("yyyyMMddHHmmss").format(cld.getTime());

        cld.add(java.util.Calendar.MINUTE, expiryMinutes);
        String vnp_ExpireDate = new java.text.SimpleDateFormat("yyyyMMddHHmmss").format(cld.getTime());

        java.util.Map<String, String> vnp_Params = new java.util.HashMap<>();
        vnp_Params.put("vnp_Version", vnp_Version);
        vnp_Params.put("vnp_Command", vnp_Command);
        vnp_Params.put("vnp_TmnCode", vnp_TmnCode);
        vnp_Params.put("vnp_Amount", String.valueOf(amountInVND));
        vnp_Params.put("vnp_CurrCode", vnp_CurrCode);
        vnp_Params.put("vnp_TxnRef", vnp_TxnRef);
        vnp_Params.put("vnp_OrderInfo", vnp_OrderInfo);
        vnp_Params.put("vnp_OrderType", orderType);
        vnp_Params.put("vnp_Locale", vnp_Locale);
        vnp_Params.put("vnp_ReturnUrl", vnp_ReturnUrl);
        vnp_Params.put("vnp_IpAddr", vnp_IpAddr);
        vnp_Params.put("vnp_CreateDate", vnp_CreateDate);
        vnp_Params.put("vnp_ExpireDate", vnp_ExpireDate);

        // 1. Sắp xếp tham số theo alpha
        java.util.List<String> fieldNames = new java.util.ArrayList<>(vnp_Params.keySet());
        java.util.Collections.sort(fieldNames);

        // 2. Build chuỗi query và chuỗi hash
        StringBuilder hashData = new StringBuilder();
        StringBuilder query = new StringBuilder();

        for (int i = 0; i < fieldNames.size(); i++) {
            String fieldName = fieldNames.get(i);
            String fieldValue = vnp_Params.get(fieldName);
            if (fieldValue != null && fieldValue.length() > 0) {
                // Encode fieldValue
                String encodedFieldValue = java.net.URLEncoder.encode(fieldValue,
                        StandardCharsets.US_ASCII);

                // Build hash data
                hashData.append(fieldName).append("=").append(encodedFieldValue); // Sửa ở đây

                // Build query
                query.append(java.net.URLEncoder.encode(fieldName, StandardCharsets.US_ASCII));
                query.append("=");
                query.append(encodedFieldValue); // Dùng lại giá trị đã encode

                if (i < fieldNames.size() - 1) {
                    hashData.append('&');
                    query.append('&');
                }
            }
        }

        // 3. Ký SHA512
        String secureHash = VNPayConfiguration.hmacSHA512(vnp_HashSecret, hashData.toString());
        query.append("&vnp_SecureHash=").append(secureHash);

        log.debug("VNPay payment request query: {}", query.toString());
        // 4. Trả về URL thanh toán
        return vnp_Url + "?" + query.toString();
    }

    /**
     * Process refund qua VNPay API
     *
     * @return vnpTxnRef của refund transaction
     */
    public String processRefund(String originalVnpTxnRef, long amount, String transactionNo,
            String transactionDate, String refundReason, String ipAddress) throws Exception {

        log.info("=== Starting VNPay refund process ===");

        String vnpTmnCode = configuration.getTmnCode();
        String vnpHashSecret = configuration.getHashSecret();

        String requestId = String.valueOf(System.currentTimeMillis());
        String createDate = ZonedDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"))
                .format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"));

        Map<String, String> vnpParams = new HashMap<>();
        vnpParams.put("vnp_RequestId", requestId);
        vnpParams.put("vnp_Version", "2.1.0");
        vnpParams.put("vnp_Command", "refund");
        vnpParams.put("vnp_TmnCode", vnpTmnCode);
        vnpParams.put("vnp_TransactionType", "02");
        vnpParams.put("vnp_TxnRef", originalVnpTxnRef);
        vnpParams.put("vnp_Amount", String.valueOf(amount * 100));
        vnpParams.put("vnp_OrderInfo", refundReason);
        vnpParams.put("vnp_TransactionNo", transactionNo);
        vnpParams.put("vnp_TransactionDate", transactionDate);
        vnpParams.put("vnp_CreateBy", "system");
        vnpParams.put("vnp_CreateDate", createDate);
        vnpParams.put("vnp_IpAddr", ipAddress);

        String hashData = String.join("|",
                requestId,
                "2.1.0",
                "refund",
                vnpTmnCode,
                "02", // vnp_TransactionType
                originalVnpTxnRef,
                String.valueOf(amount * 100),
                transactionNo,
                transactionDate,
                "system", // vnp_CreateBy
                createDate,
                ipAddress,
                refundReason);

        String vnpSecureHash = VNPayConfiguration.hmacSHA512(vnpHashSecret, hashData.toString());
        vnpParams.put("vnp_SecureHash", vnpSecureHash);

        String response = sendJsonHttpRequest(configuration.getApiUrl(), vnpParams);

        Map<String, String> responseParams = parseJsonResponse(response);
        String responseCode = responseParams.get("vnp_ResponseCode");
        String message = responseParams.get("vnp_Message");

        if (!"00".equals(responseCode)) {
            throw new Exception("VNPay refund failed: " + message + " (Code: " + responseCode + ")");
        }
        log.info("HashData before sign: {}", hashData.toString());
        log.info("Secure hash generated: {}", vnpSecureHash);
        log.info("=== VNPay refund request sent successfully - TxnRef: {} ===", originalVnpTxnRef);
        return originalVnpTxnRef;
    }

    private String sendJsonHttpRequest(String apiUrl, Map<String, String> params) throws Exception {
        ObjectMapper objectMapper = new ObjectMapper();
        String jsonPayload = objectMapper.writeValueAsString(params);

        log.debug("Sending JSON request to: {}", apiUrl);
        log.debug("Payload: {}", jsonPayload);

        URL url = new URL(apiUrl);
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();

        try {
            connection.setRequestMethod("POST");
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setDoOutput(true);
            connection.setConnectTimeout(30000);
            connection.setReadTimeout(30000);

            try (OutputStream os = connection.getOutputStream()) {
                byte[] input = jsonPayload.getBytes(StandardCharsets.UTF_8);
                os.write(input, 0, input.length);
            }

            int responseCode = connection.getResponseCode();
            log.debug("HTTP Response Code: {}", responseCode);

            BufferedReader reader = new BufferedReader(new InputStreamReader(
                    (responseCode >= 200 && responseCode < 300) ? connection.getInputStream()
                            : connection.getErrorStream(),
                    StandardCharsets.UTF_8));

            StringBuilder response = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                response.append(line);
            }
            reader.close();

            if (responseCode < 200 || responseCode >= 300) {
                throw new Exception(
                        "HTTP request failed with code: " + responseCode + ", response: " + response.toString());
            }

            return response.toString();
        } finally {
            connection.disconnect();
        }
    }

    private Map<String, String> parseJsonResponse(String jsonResponse) {
        Map<String, String> result = new HashMap<>();

        try {
            ObjectMapper objectMapper = new ObjectMapper();
            result = objectMapper.readValue(jsonResponse,
                    new TypeReference<Map<String, String>>() {
                    });
        } catch (Exception e) {
            log.error("Error parsing JSON response: {}", e.getMessage());
        }

        return result;
    }

    public boolean isValidIpnSignature(Map<String, String> ipnParams) {
        String vnp_HashSecret = configuration.getHashSecret();

        // Lấy vnp_SecureHash từ map và xóa nó ra khỏi map
        String secureHash = ipnParams.remove("vnp_SecureHash");

        // Sắp xếp các tham số còn lại theo thứ tự alphabet
        java.util.List<String> fieldNames = new java.util.ArrayList<>(ipnParams.keySet());
        java.util.Collections.sort(fieldNames);

        // Tạo chuỗi hash data
        StringBuilder hashData = new StringBuilder();
        for (int i = 0; i < fieldNames.size(); i++) {
            String fieldName = fieldNames.get(i);
            String fieldValue = ipnParams.get(fieldName);
            if (fieldValue != null && fieldValue.length() > 0) {
                hashData.append(fieldName);
                hashData.append('=');
                hashData.append(java.net.URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII));
                if (i < fieldNames.size() - 1) {
                    hashData.append('&');
                }
            }
        }

        // Ký và so sánh
        String calculatedHash = VNPayConfiguration.hmacSHA512(vnp_HashSecret, hashData.toString());
        return calculatedHash.equals(secureHash);
    }
}
