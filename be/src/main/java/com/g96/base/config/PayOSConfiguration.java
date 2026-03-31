package com.g96.base.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import lombok.Getter;
import lombok.Setter;
import vn.payos.PayOS;
import vn.payos.core.ClientOptions;

@Configuration
@Getter
@Setter
public class PayOSConfiguration {

    @Value("${payos.clientId}")
    private String clientId;

    @Value("${payos.apiKey}")
    private String apiKey;

    @Value("${payos.checkSumKey}")
    private String checkSumKey;

    @Value("${payos.returnUrl}")
    private String returnUrl;

    @Value("${payos.cancelUrl}")
    private String cancelUrl;

    @Bean
    public PayOS payOs(){

        ClientOptions options = ClientOptions.builder()
                .clientId(clientId)
                .apiKey(apiKey)
                .checksumKey(checkSumKey)
                .logLevel(ClientOptions.LogLevel.valueOf("DEBUG"))
                .build();
        return new PayOS(options);
    }

}
