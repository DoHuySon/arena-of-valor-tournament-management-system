package com.g96.base.enums;

public enum VNPayResponseCode {
    SUCCESS("00", "Giao dịch thành công."),
    TRANSACTION_ALREADY_EXISTS("01", "Giao dịch đã tồn tại."), // Mới bổ sung
    INVALID_MERCHANT("02", "Merchant không hợp lệ (IP, domain không đúng,...)."), // Mới bổ sung
    INVALID_DATA_FORMAT("03", "Dữ liệu gửi lên không đúng định dạng."), // Mới bổ sung
    WEBSITE_LOCKED("04", "Khởi tạo giao dịch không thành công do Website đang bị tạm khóa."), // Mới bổ sung
    PAYMENT_GATEWAY_MAINTENANCE("05", "Giao dịch không thành công do Cổng thanh toán đang bảo trì."), // Mới bổ sung
    SUSPECT_FRAUD("07",
            "Trừ tiền thành công, nhưng giao dịch bị nghi ngờ (liên quan tới lừa đảo, giao dịch bất thường)."),
    BANK_SYSTEM_ERROR("08", "Giao dịch không thành công do hệ thống Ngân hàng/Tổ chức thẻ có lỗi."), // Mới bổ sung
    NOT_REGISTERED("09", "Giao dịch không thành công: Thẻ/Tài khoản chưa đăng ký dịch vụ thanh toán trực tuyến."),
    INVALID_AUTHENTICATION("10",
            "Giao dịch không thành công: Khách hàng xác thực thông tin thẻ/tài khoản không đúng quá 3 lần."),
    PAYMENT_EXPIRED("11", "Giao dịch không thành công: Đã hết hạn chờ thanh toán."),
    ACCOUNT_LOCKED("12", "Giao dịch không thành công: Thẻ/Tài khoản của khách hàng bị khóa."),
    INVALID_OTP("13", "Giao dịch không thành công: Nhập sai mật khẩu xác thực giao dịch (OTP)."),
    CUSTOMER_CANCEL("24", "Giao dịch không thành công: Khách hàng hủy giao dịch."),
    INSUFFICIENT_FUNDS("51", "Giao dịch không thành công: Tài khoản của quý khách không đủ số dư."),
    EXCEED_LIMIT("65", "Giao dịch không thành công: Tài khoản của Quý khách đã vượt quá hạn mức giao dịch trong ngày."),
    BANK_MAINTENANCE("75", "Giao dịch không thành công: Ngân hàng thanh toán đang bảo trì."),
    INVALID_PAYMENT_PASSWORD("79", "Giao dịch không thành công: KH nhập sai mật khẩu thanh toán quá số lần quy định."),
    BANK_UNAVAILABLE("91", "Ngân hàng/Tổ chức thẻ không đáp ứng giao dịch."), // Mới bổ sung
    BANK_REJECT_INSUFFICIENT_INFO("92", "Ngân hàng/Tổ chức thẻ từ chối giao dịch do không xác thực được thông tin KH."), // Mới
                                                                                                                         // bổ
                                                                                                                         // sung
    BANK_REJECT_OVERDRAFT("93", "Giao dịch không thành công do thẻ/tài khoản hết hạn/khóa/vượt quá hạn mức."), // Mới bổ
                                                                                                               // sung
    BANK_REJECT_OTHER("94",
            "Giao dịch không thành công do Ngân hàng/Tổ chức thẻ từ chối/không thực hiện được giao dịch."), // Mới bổ
                                                                                                            // sung
    INVALID_SIGNATURE("97", "Chữ ký không hợp lệ (vnp_SecureHash không đúng)."), // Mới bổ sung (Rất quan trọng)
    OTHER_ERROR("99", "Giao dịch không thành công: Lỗi không xác định hoặc lỗi khác.");

    private final String code;
    private final String message;

    VNPayResponseCode(String code, String message) {
        this.code = code;
        this.message = message;
    }

    public String getCode() {
        return code;
    }

    public String getMessage() {
        return message;
    }

    /**
     * Phương thức tìm kiếm Enum dựa trên mã code (String) nhận được từ VNPAY.
     *
     * @param code Mã phản hồi nhận được từ VNPAY (vnp_ResponseCode).
     * @return Enum VNPayResponseCode tương ứng, hoặc OTHER_ERROR nếu không tìm
     *         thấy.
     */
    public static VNPayResponseCode fromCode(String code) {
        for (VNPayResponseCode responseCode : VNPayResponseCode.values()) {
            if (responseCode.getCode().equals(code)) {
                return responseCode;
            }
        }
        return OTHER_ERROR;
    }
}
