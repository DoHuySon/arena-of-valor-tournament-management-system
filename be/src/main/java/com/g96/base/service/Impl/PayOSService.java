package com.g96.base.service.Impl;

import org.springframework.stereotype.Service;

import com.g96.base.config.PayOSConfiguration;

import jakarta.servlet.http.HttpServletRequest;
import vn.payos.PayOS;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkRequest;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;

@Service
public class PayOSService {

    private final PayOS payOS;
    private final PayOSConfiguration payOSConfiguration;

    public PayOSService(PayOS payOS, PayOSConfiguration payOSConfiguration) {
        this.payOS = payOS;
        this.payOSConfiguration = payOSConfiguration;
    }

    public String createPaymentUrl(long amount, long orderCode, String description, Long expiredAt) {
        try {
            final String returnUrl = payOSConfiguration.getReturnUrl();
            final String cancelUrl = payOSConfiguration.getCancelUrl();

            CreatePaymentLinkRequest paymentRequest = new CreatePaymentLinkRequest();
            paymentRequest.setOrderCode(orderCode);
            paymentRequest.setAmount(amount);
            paymentRequest.setDescription(description);
            paymentRequest.setReturnUrl(returnUrl);
            paymentRequest.setCancelUrl(cancelUrl);
            paymentRequest.setExpiredAt(expiredAt);

            CreatePaymentLinkResponse data = payOS.paymentRequests().create(paymentRequest);
            String checkoutUrl = data.getCheckoutUrl();
            return checkoutUrl;
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("PayOS error: " + e.getMessage());
        }
    }

    /**
     * Hủy payment link trên PayOS
     *
     * @param orderCode          mã đơn hàng (orderCode khi tạo payment link)
     * @param cancellationReason lý do hủy (optional, có thể null)
     * @return true nếu hủy thành công, false nếu không
     */
    public boolean cancelPaymentLink(Long orderCode, String cancellationReason) {
        try {
            // PayOS SDK v2 sử dụng method cancel() với orderCode
            payOS.paymentRequests().cancel(orderCode, cancellationReason);
            System.out.println("PayOS: Successfully cancelled payment link with orderCode: " + orderCode);
            return true;
        } catch (Exception e) {
            System.err.println("PayOS: Failed to cancel payment link with orderCode: " + orderCode);
            System.err.println("   Error: " + e.getMessage());
            e.printStackTrace();
            // Không throw exception, return false để caller tự xử lý
            return false;
        }
    }

    private String getBaseUrl(HttpServletRequest request) {
        String scheme = request.getScheme();
        String serverName = request.getServerName();
        int serverPort = request.getServerPort();
        String contextPath = request.getContextPath();

        String url = scheme + "://" + serverName;
        if ((scheme.equals("http") && serverPort != 80)
                || (scheme.equals("https") && serverPort != 443)) {
            url += ":" + serverPort;
        }
        url += contextPath;
        return url;
    }
}
